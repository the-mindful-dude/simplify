import { createRequire } from 'node:module';

import type {
  AssetCategory,
  AssetManifest,
  ConfigurationChange,
  EnvironmentVariable,
  InstallationMode,
  InstallationModeDefinition,
  PackageDependency,
  ProjectConfiguration,
  RegistryDependency,
} from '@simplify-dev/schemas';

export interface ResolvedAsset {
  readonly id: string;
  readonly version: string;
  readonly category: AssetCategory;
}

export interface InstallationModeAssignment {
  readonly assetId: string;
  readonly mode: InstallationMode;
}

export interface FileMapping {
  readonly source: string;
  readonly target: string;
  readonly assetId: string;
}

export interface ResolutionResult {
  readonly assets: readonly ResolvedAsset[];
  readonly registryDependencies: readonly RegistryDependency[];
  readonly packageDependencies: readonly PackageDependency[];
  readonly installationModes: readonly InstallationModeAssignment[];
  readonly fileMappings: readonly FileMapping[];
  readonly environmentVariables: readonly EnvironmentVariable[];
  readonly configurationChanges: readonly ConfigurationChange[];
}

export interface GraphNode {
  readonly id: string;
  readonly version: string;
}

export interface GraphEdge {
  readonly from: string;
  readonly to: string;
  readonly versionConstraint: string;
}

export interface DependencyGraph {
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
}

export interface Conflict {
  readonly type: 'cycle' | 'version' | 'file-target' | 'missing-dependency';
  readonly message: string;
  readonly details: Readonly<Record<string, unknown>>;
}

export interface ResolverOptions {
  readonly defaultMode?: InstallationMode;
  readonly rootVersion?: string;
  readonly listVersions?: (id: string) => Promise<readonly string[]>;
}

export type AssetManifestLoader = (
  id: string,
  version?: string,
) => Promise<AssetManifest | undefined>;

export class ResolutionError extends Error {
  readonly code: string;
  readonly details: Readonly<Record<string, unknown>>;

  constructor(code: string, message: string, details: Readonly<Record<string, unknown>> = {}) {
    super(message);
    this.name = 'ResolutionError';
    this.code = code;
    this.details = details;
  }
}

// ---------------------------------------------------------------------------
// SemVer range support
// ---------------------------------------------------------------------------

interface SemVerApi {
  valid(version: string): string | null;
  validRange(range: string): string | null;
  compare(left: string, right: string): number;
  satisfies(version: string, range: string): boolean;
  intersects(left: string, right: string): boolean;
}

const require = createRequire(import.meta.url);
const semver = require('semver') as SemVerApi;

type SemVer = string;

function parseVersion(version: string): SemVer | null {
  return semver.valid(version);
}

function compare(left: SemVer, right: SemVer): number {
  return semver.compare(left, right);
}

function parseRange(range: string): string | null {
  return range.trim() === '' || range.trim() === '*' ? '*' : semver.validRange(range);
}

function satisfies(version: SemVer, range: string): boolean {
  return semver.satisfies(version, range);
}

function rangeString(range: string | null | undefined): string {
  return range ?? '*';
}

function rangeIntersects(left: string, right: string): boolean {
  return semver.intersects(left, right);
}

// ---------------------------------------------------------------------------
// Dependency resolver
// ---------------------------------------------------------------------------

export class DependencyResolver {
  private readonly loadAsset: AssetManifestLoader;
  private readonly options: Readonly<ResolverOptions>;

  constructor(loadAsset: AssetManifestLoader, options: Readonly<ResolverOptions> = {}) {
    this.loadAsset = loadAsset;
    this.options = options;
  }

  private async loadResolvedAsset(
    id: string,
    constraint?: string,
    exactVersion?: string,
  ): Promise<AssetManifest> {
    let selectedVersion = exactVersion;
    if (!selectedVersion && constraint && this.options.listVersions) {
      const parsed = parseRange(constraint);
      if (!parsed) {
        throw new ResolutionError(
          'UNSUPPORTED_VERSION_CONSTRAINT',
          `Dependency "${id}" uses unsupported version constraint "${constraint}".`,
          { dependencyId: id, constraint },
        );
      }
      const available = await this.options.listVersions(id);
      const candidates = available
        .map((version) => ({ version, parsed: parseVersion(version) }))
        .filter(
          (entry): entry is { version: string; parsed: SemVer } =>
            entry.parsed !== null && satisfies(entry.parsed, parsed),
        )
        .sort((left, right) => compare(right.parsed, left.parsed));
      selectedVersion = candidates[0]?.version;
      if (!selectedVersion) {
        throw new ResolutionError(
          'VERSION_NOT_FOUND',
          `No published version of "${id}" satisfies "${constraint}".`,
          { dependencyId: id, constraint, availableVersions: available },
        );
      }
    }

    const manifest = await this.loadAsset(id, selectedVersion);
    if (!manifest) {
      throw new ResolutionError(
        'MISSING_ASSET',
        `Registry asset "${id}"${selectedVersion ? `@${selectedVersion}` : ''} was not found.`,
        { assetId: id, version: selectedVersion },
      );
    }
    const qualifiedReference = /^@([^/]+)\/(.+)$/.exec(id);
    const expectedAssetId = qualifiedReference?.[2] ?? id;
    const expectedPublisher = qualifiedReference?.[1];
    if (
      manifest.id !== expectedAssetId ||
      (expectedPublisher !== undefined &&
        manifest.publisher.toLocaleLowerCase() !== expectedPublisher.toLocaleLowerCase())
    ) {
      throw new ResolutionError(
        'ASSET_IDENTITY_MISMATCH',
        `Registry returned "${manifest.publisher}/${manifest.id}" for requested asset "${id}".`,
        {
          requestedReference: id,
          expectedAssetId,
          expectedPublisher,
          actualAssetId: manifest.id,
          actualPublisher: manifest.publisher,
        },
      );
    }
    if (constraint) {
      const parsed = parseRange(constraint);
      const actual = parseVersion(manifest.version);
      if (!parsed || !actual || !satisfies(actual, parsed)) {
        throw new ResolutionError(
          'VERSION_CONSTRAINT_UNSATISFIED',
          `Resolved version "${manifest.version}" of "${id}" does not satisfy "${constraint}".`,
          { dependencyId: id, resolvedVersion: manifest.version, constraint },
        );
      }
    }
    if (selectedVersion && manifest.version !== selectedVersion) {
      throw new ResolutionError(
        'REGISTRY_VERSION_MISMATCH',
        `Registry returned "${id}@${manifest.version}" for requested version "${selectedVersion}".`,
        { dependencyId: id, requestedVersion: selectedVersion, actualVersion: manifest.version },
      );
    }
    return manifest;
  }

  private async selectCompatibleAssets(
    assetIds: readonly string[],
    defaultMode: InstallationMode,
    exactRootVersions: ReadonlyMap<string, string> = new Map(),
  ): Promise<Map<string, AssetManifest>> {
    interface Requirement {
      readonly id: string;
      readonly constraint?: string;
      readonly exactVersion?: string;
    }

    const maxAssets = 500;
    const maxAttempts = 5_000;
    let attempts = 0;

    const search = async (
      pending: readonly Requirement[],
      assignments: ReadonlyMap<string, AssetManifest>,
      expanded: ReadonlySet<string>,
    ): Promise<Map<string, AssetManifest> | null> => {
      if (pending.length === 0) {
        return new Map(assignments);
      }
      if (assignments.size > maxAssets || attempts >= maxAttempts) {
        throw new ResolutionError(
          'RESOLUTION_LIMIT_EXCEEDED',
          'Dependency resolution exceeded its safety limit.',
          { assetLimit: maxAssets, attemptLimit: maxAttempts },
        );
      }

      const [requirement, ...remaining] = pending;
      if (!requirement) return new Map(assignments);
      const existing = assignments.get(requirement.id);
      if (existing) {
        if (requirement.exactVersion && existing.version !== requirement.exactVersion) {
          return null;
        }
        if (requirement.constraint) {
          const range = parseRange(requirement.constraint);
          const version = parseVersion(existing.version);
          if (!range) {
            throw new ResolutionError(
              'UNSUPPORTED_VERSION_CONSTRAINT',
              `Dependency "${requirement.id}" uses unsupported version constraint "${requirement.constraint}".`,
              { dependencyId: requirement.id, constraint: requirement.constraint },
            );
          }
          if (!version || !satisfies(version, range)) return null;
        }

        if (expanded.has(requirement.id)) {
          return search(remaining, assignments, expanded);
        }

        const mode = selectInstallationMode(existing, defaultMode);
        const dependencies = getRegistryDependencies(existing, mode).map((dependency) => ({
          id: dependency.id,
          constraint: dependency.version,
        }));
        const nextExpanded = new Set(expanded).add(requirement.id);
        return search([...remaining, ...dependencies], assignments, nextExpanded);
      }

      let candidates: Array<string | undefined>;
      if (requirement.exactVersion) {
        candidates = [requirement.exactVersion];
      } else if (this.options.listVersions && requirement.constraint) {
        const available = await this.options.listVersions(requirement.id);
        const range = requirement.constraint ? parseRange(requirement.constraint) : null;
        if (requirement.constraint && !range) {
          throw new ResolutionError(
            'UNSUPPORTED_VERSION_CONSTRAINT',
            `Dependency "${requirement.id}" uses unsupported version constraint "${requirement.constraint}".`,
            { dependencyId: requirement.id, constraint: requirement.constraint },
          );
        }
        candidates = available
          .map((version) => ({ version, parsed: parseVersion(version) }))
          .filter(
            (entry): entry is { version: string; parsed: SemVer } =>
              entry.parsed !== null && (!range || satisfies(entry.parsed, range)),
          )
          .sort((left, right) => compare(right.parsed, left.parsed))
          .map((entry) => entry.version);
        if (candidates.length === 0) {
          throw new ResolutionError(
            'VERSION_NOT_FOUND',
            `No published version of "${requirement.id}" satisfies "${requirement.constraint ?? '*'}".`,
            {
              dependencyId: requirement.id,
              constraint: requirement.constraint ?? '*',
              availableVersions: available,
            },
          );
        }
      } else {
        candidates = [undefined];
      }

      let lastLoadError: unknown;
      let lastSearchError: unknown;
      let loadedCandidate = false;
      for (const candidate of candidates) {
        attempts += 1;
        let manifest: AssetManifest;
        try {
          manifest = await this.loadResolvedAsset(
            requirement.id,
            requirement.constraint,
            candidate,
          );
        } catch (error) {
          lastLoadError = error;
          continue;
        }

        loadedCandidate = true;
        const nextAssignments = new Map(assignments).set(requirement.id, manifest);
        const mode = selectInstallationMode(manifest, defaultMode);
        const dependencies = getRegistryDependencies(manifest, mode).map((dependency) => ({
          id: dependency.id,
          constraint: dependency.version,
        }));
        const nextExpanded = new Set(expanded).add(requirement.id);
        try {
          const result = await search(
            [...remaining, ...dependencies],
            nextAssignments,
            nextExpanded,
          );
          if (result) return result;
        } catch (error) {
          lastSearchError = error;
        }
      }

      if (lastSearchError instanceof Error) throw lastSearchError;
      if (!loadedCandidate && lastLoadError instanceof Error) throw lastLoadError;
      return null;
    };

    const roots = assetIds.map((id, index) => {
      const exactVersion =
        exactRootVersions.get(id) ?? (index === 0 ? this.options.rootVersion : undefined);
      return exactVersion === undefined ? { id } : { id, exactVersion };
    });
    const result = await search(roots, new Map(), new Set());
    if (!result) {
      throw new ResolutionError(
        'VERSION_CONFLICT',
        'No compatible set of published asset versions satisfies the dependency graph.',
        { assetIds },
      );
    }
    return result;
  }

  async resolve(
    assetIds: string[],
    projectConfig: ProjectConfiguration,
  ): Promise<ResolutionResult> {
    const defaultMode = this.options.defaultMode ?? projectConfig.installation.defaultMode;
    const visited = new Map<string, AssetManifest>();
    const visiting = new Set<string>();
    const registryDependencies: RegistryDependency[] = [];
    const packageDependencies: PackageDependency[] = [];
    const installationModes: InstallationModeAssignment[] = [];
    const fileMappings: FileMapping[] = [];
    const environmentVariables: EnvironmentVariable[] = [];
    const configurationChanges: ConfigurationChange[] = [];
    const seenFileTargets = new Set<string>();
    const selectedAssets = await this.selectCompatibleAssets(assetIds, defaultMode);

    const visit = async (id: string, constraint?: string): Promise<void> => {
      const existing = visited.get(id);
      if (existing) {
        if (constraint) {
          const parsed = parseRange(constraint);
          const actual = parseVersion(existing.version);
          if (!parsed || !actual || !satisfies(actual, parsed)) {
            throw new ResolutionError(
              'VERSION_CONFLICT',
              `Selected version "${existing.version}" of "${id}" does not satisfy every dependency constraint; the new requirement is "${constraint}".`,
              { dependencyId: id, selectedVersion: existing.version, constraint },
            );
          }
        }
        return;
      }
      if (visiting.has(id)) {
        throw new ResolutionError(
          'CYCLE_DETECTED',
          `Circular dependency detected involving "${id}".`,
          { assetId: id },
        );
      }
      visiting.add(id);
      try {
        const manifest =
          selectedAssets.get(id) ?? (await this.loadResolvedAsset(id, constraint, undefined));
        const mode = selectInstallationMode(manifest, defaultMode);
        const registryDeps = getRegistryDependencies(manifest, mode);
        const packageDeps = [
          ...(manifest.dependencies?.packages ?? []),
          ...(mode.dependencies?.packages ?? []),
        ];

        for (const dependency of registryDeps) {
          registryDependencies.push(dependency);
          await visit(dependency.id, dependency.version);
        }
        for (const dependency of packageDeps) packageDependencies.push(dependency);

        installationModes.push({ assetId: id, mode: mode.mode });

        for (const file of mode.files ?? []) {
          if (seenFileTargets.has(file.target)) {
            throw new ResolutionError(
              'DUPLICATE_FILE_TARGET',
              `Duplicate file target "${file.target}".`,
              { target: file.target, assetId: id },
            );
          }
          seenFileTargets.add(file.target);
          fileMappings.push({ source: file.source, target: file.target, assetId: id });
        }
        for (const variable of mode.environment ?? []) environmentVariables.push(variable);
        for (const change of mode.configuration ?? []) configurationChanges.push(change);

        visited.set(id, manifest);
      } finally {
        visiting.delete(id);
      }
    };

    for (let index = 0; index < assetIds.length; index += 1) {
      await visit(assetIds[index]!);
    }

    return {
      assets: [...visited.entries()].map(([id, manifest]) => ({
        id,
        version: manifest.version,
        category: manifest.category,
      })),
      registryDependencies: deduplicateRegistryDependencies(registryDependencies),
      packageDependencies: deduplicatePackageDependencies(packageDependencies),
      installationModes,
      fileMappings,
      environmentVariables,
      configurationChanges,
    };
  }

  async resolveAssetGraph(assetId: string, version: string): Promise<DependencyGraph> {
    const defaultMode = this.options.defaultMode ?? 'source';
    const selectedAssets = await this.selectCompatibleAssets(
      [assetId],
      defaultMode,
      new Map([[assetId, version]]),
    );
    const nodes: GraphNode[] = [];
    const edges: GraphEdge[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = async (id: string, from?: string, versionConstraint?: string): Promise<void> => {
      if (from) {
        edges.push({
          from,
          to: id,
          versionConstraint: versionConstraint ?? '*',
        });
      }
      if (visited.has(id) || visiting.has(id)) return;

      visiting.add(id);
      try {
        const manifest =
          selectedAssets.get(id) ??
          (await this.loadResolvedAsset(id, versionConstraint, undefined));
        nodes.push({ id, version: manifest.version });

        const mode = selectInstallationMode(manifest, defaultMode);
        const dependencies = getRegistryDependencies(manifest, mode);
        for (const dependency of dependencies) {
          await visit(dependency.id, id, dependency.version);
        }
        visited.add(id);
      } finally {
        visiting.delete(id);
      }
    };

    await visit(assetId);
    return { nodes, edges };
  }

  detectCycles(graph: DependencyGraph): boolean {
    const adjacency = new Map<string, string[]>();
    for (const node of graph.nodes) {
      adjacency.set(node.id, []);
    }
    for (const edge of graph.edges) {
      const targets = adjacency.get(edge.from) ?? [];
      targets.push(edge.to);
      adjacency.set(edge.from, targets);
    }

    const visited = new Set<string>();
    const stack = new Set<string>();

    const walk = (id: string): boolean => {
      if (stack.has(id)) {
        return true;
      }
      if (visited.has(id)) {
        return false;
      }
      visited.add(id);
      stack.add(id);
      for (const target of adjacency.get(id) ?? []) {
        if (walk(target)) {
          return true;
        }
      }
      stack.delete(id);
      return false;
    };

    for (const node of graph.nodes) {
      if (!visited.has(node.id) && walk(node.id)) {
        return true;
      }
    }
    return false;
  }

  detectConflicts(graph: DependencyGraph): Conflict[] {
    const conflicts: Conflict[] = [];

    const byTarget = new Map<string, GraphEdge[]>();
    for (const edge of graph.edges) {
      const list = byTarget.get(edge.to) ?? [];
      list.push(edge);
      byTarget.set(edge.to, list);
    }

    const nodeById = new Map<string, GraphNode>();
    for (const node of graph.nodes) {
      nodeById.set(node.id, node);
    }

    for (const [targetId, incoming] of byTarget) {
      const constraints = incoming.map((edge) => edge.versionConstraint);
      const parsed = constraints.map((constraint) => parseRange(constraint));

      for (let i = 0; i < parsed.length; i += 1) {
        for (let j = i + 1; j < parsed.length; j += 1) {
          const left = parsed[i];
          const right = parsed[j];
          if (!left || !right || !rangeIntersects(left, right)) {
            conflicts.push({
              type: 'version',
              message: `Incompatible version constraints for "${targetId}": ${rangeString(
                left,
              )} vs ${rangeString(right)}.`,
              details: {
                dependencyId: targetId,
                left: rangeString(left),
                right: rangeString(right),
              },
            });
          }
        }
      }

      const node = nodeById.get(targetId);
      if (node) {
        const nodeVersion = parseVersion(node.version);
        if (nodeVersion) {
          for (const edge of incoming) {
            const parsed = parseRange(edge.versionConstraint);
            if (parsed && !satisfies(nodeVersion, parsed)) {
              conflicts.push({
                type: 'version',
                message: `Resolved version "${node.version}" of "${targetId}" does not satisfy constraint "${edge.versionConstraint}" required by "${edge.from}".`,
                details: {
                  dependencyId: targetId,
                  resolvedVersion: node.version,
                  requiredBy: edge.from,
                  constraint: edge.versionConstraint,
                },
              });
            }
          }
        }
      }
    }

    return conflicts;
  }
}

function selectInstallationMode(
  manifest: AssetManifest,
  defaultMode: InstallationMode,
): InstallationModeDefinition {
  const modes = manifest.installation?.modes ?? [];
  const matched = modes.find((mode) => mode.mode === defaultMode);
  if (matched) {
    return matched;
  }
  if (modes.length > 0) {
    return modes[0]!;
  }
  return { mode: defaultMode };
}

function getRegistryDependencies(
  manifest: AssetManifest,
  mode: InstallationModeDefinition,
): RegistryDependency[] {
  const dependencies = [
    ...(manifest.dependencies?.registry ?? []),
    ...(mode.dependencies?.registry ?? []),
  ];
  if (manifest.category !== 'recipes' || !manifest.composition) {
    return dependencies;
  }

  const selectedOptionalComponents = new Set(
    manifest.composition.bindings.flatMap((binding) => [binding.consumer, binding.provider]),
  );
  for (const component of manifest.composition.components) {
    if (!component.optional || selectedOptionalComponents.has(component.id)) {
      dependencies.push({ id: component.id, version: component.version });
    }
  }
  return dependencies;
}

function deduplicateRegistryDependencies(
  dependencies: readonly RegistryDependency[],
): RegistryDependency[] {
  const seen = new Set<string>();
  const result: RegistryDependency[] = [];
  for (const dependency of dependencies) {
    if (seen.has(dependency.id)) {
      continue;
    }
    seen.add(dependency.id);
    result.push(dependency);
  }
  return result;
}

function deduplicatePackageDependencies(
  dependencies: readonly PackageDependency[],
): PackageDependency[] {
  const seen = new Set<string>();
  const result: PackageDependency[] = [];
  for (const dependency of dependencies) {
    if (seen.has(dependency.name)) {
      continue;
    }
    seen.add(dependency.name);
    result.push(dependency);
  }
  return result;
}

/** Creates a resolver with the supported version-selection and installation policies. */
export function createDependencyResolver(
  loadAsset: AssetManifestLoader,
  options: Readonly<ResolverOptions> = {},
): DependencyResolver {
  return new DependencyResolver(loadAsset, options);
}
