import { createHash } from 'node:crypto';
import Ajv2020 from 'ajv/dist/2020.js';
import { assetManifestSchema } from '@simplify-dev/schemas';
import { GitHubIntegrationError } from './errors.js';
import type { GitHubAppClient } from './ports.js';
import type { RepositorySourceProvider } from '@simplify-dev/schemas';
import {
  createGitHubRepositorySourceProvider,
  type GitHubRepositorySourceContext,
} from './repository-source.js';
import type { GitHubAccountConnectionService } from './account-connections.js';

export interface PublicationSourceSelection {
  readonly organizationId: string;
  readonly accountConnectionId: string;
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
  /** Branch, tag, release tag or commit ref supplied by the publication flow. */
  readonly ref: string;
  readonly manifestPaths: readonly string[];
  readonly actorId: string;
}

export interface PublicationSourceSnapshot {
  readonly organizationId: string;
  readonly accountConnectionId: string;
  readonly githubAccountId: string;
  readonly accountType: 'User' | 'Organization';
  readonly accountLogin: string;
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
  readonly url: string;
  readonly requestedRef: string;
  readonly commitSha: string;
  readonly manifestPaths: readonly string[];
  readonly actorId: string;
  readonly capturedAt: string;
}

export interface PublicationManifestFile {
  readonly path: string;
  readonly content: string;
}

export interface PublicationSourceFile extends PublicationManifestFile {
  readonly integrity: string;
  readonly size: number;
}

export interface PublicationAssetBundle {
  readonly manifestPath: string;
  readonly manifest: Readonly<Record<string, unknown>>;
  readonly files: readonly PublicationSourceFile[];
}

export interface GitHubPublicationSourceServiceOptions {
  readonly appClient: GitHubAppClient;
  readonly connections: GitHubAccountConnectionService;
  readonly sourceProvider?: RepositorySourceProvider<GitHubRepositorySourceContext>;
  readonly now?: () => Date;
}

const shaPattern = /^[0-9a-f]{40,64}$/i;
const MAX_MANIFEST_FILE_BYTES = 1_000_000;
const MAX_PUBLICATION_MANIFEST_BYTES = 5_000_000;
const MAX_ASSET_FILE_BYTES = 2_000_000;
const MAX_PUBLICATION_FILE_BYTES = 10_000_000;
const MAX_PUBLICATION_FILE_REFERENCES = 500;
const SOURCE_READ_CONCURRENCY = 8;

const manifestAjv = new Ajv2020({ allErrors: true, strict: true });
const assetManifestValidator = manifestAjv.compile(
  assetManifestSchema as Parameters<typeof manifestAjv.compile>[0],
);

function hasControlCharacters(value: string): boolean {
  return Array.from(value).some((character) => {
    const code = character.charCodeAt(0);
    return code < 0x20 || code === 0x7f;
  });
}

function validatePaths(paths: readonly string[]): readonly string[] {
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 100) {
    throw new GitHubIntegrationError(
      'manifest_path_invalid',
      'A publication must declare 1 to 100 manifest paths.',
    );
  }

  const normalized = paths.map((path) => {
    if (
      typeof path !== 'string' ||
      path.length === 0 ||
      path.length > 512 ||
      path.startsWith('/') ||
      path.includes('\\') ||
      hasControlCharacters(path) ||
      path.split('/').some((part) => part === '' || part === '.' || part === '..') ||
      !path.endsWith('.json') ||
      path.includes('*')
    ) {
      throw new GitHubIntegrationError(
        'manifest_path_invalid',
        'Manifest paths must be explicit relative JSON paths without traversal or glob patterns.',
      );
    }
    return path;
  });

  if (new Set(normalized).size !== normalized.length) {
    throw new GitHubIntegrationError('manifest_path_invalid', 'Manifest paths must be unique.');
  }
  return normalized;
}

function validateRef(ref: string): string {
  const value = ref.trim();
  if (!value || value.length > 255 || value.startsWith('-') || hasControlCharacters(value)) {
    throw new GitHubIntegrationError(
      'repository_ref_not_found',
      'A valid branch, tag or commit ref is required.',
    );
  }
  return value;
}

function validateAssetManifest(
  manifest: unknown,
  manifestPath: string,
): Readonly<Record<string, unknown>> {
  if (!assetManifestValidator(manifest)) {
    const issues = (assetManifestValidator.errors ?? [])
      .slice(0, 8)
      .map((error) => `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`)
      .join('; ');
    throw new GitHubIntegrationError(
      'repository_file_invalid',
      `Asset manifest "${manifestPath}" does not match the canonical asset schema: ${issues}`,
    );
  }

  return manifest as Readonly<Record<string, unknown>>;
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let nextIndex = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      try {
        results[index] = await mapper(items[index]!);
      } catch (error) {
        nextIndex = items.length;
        throw error;
      }
    }
  });
  await Promise.all(workers);
  return results;
}

function assetRelativePaths(manifest: Readonly<Record<string, unknown>>): readonly string[] {
  const value = manifest;
  const paths: string[] = [];
  const add = (candidate: unknown) => {
    if (
      typeof candidate !== 'string' ||
      candidate.length === 0 ||
      candidate.length > 512 ||
      candidate.startsWith('/') ||
      candidate.includes('\\') ||
      hasControlCharacters(candidate) ||
      candidate.split('/').some((part) => part === '' || part === '.' || part === '..') ||
      /^[A-Za-z]:/.test(candidate)
    ) {
      throw new GitHubIntegrationError(
        'manifest_path_invalid',
        'Asset file paths must be safe relative paths.',
      );
    }
    paths.push(candidate);
  };
  if (!Array.isArray(value.implementations)) {
    throw new GitHubIntegrationError(
      'repository_file_invalid',
      'An asset manifest must declare implementations.',
    );
  }
  for (const implementation of value.implementations) {
    if (!implementation || typeof implementation !== 'object' || Array.isArray(implementation)) {
      throw new GitHubIntegrationError(
        'repository_file_invalid',
        'An implementation declaration is invalid.',
      );
    }
    add((implementation as Record<string, unknown>).entry);
  }
  if (value.preview && typeof value.preview === 'object' && !Array.isArray(value.preview)) {
    add((value.preview as Record<string, unknown>).entry);
  }
  if (
    value.documentation &&
    typeof value.documentation === 'object' &&
    !Array.isArray(value.documentation)
  ) {
    const docs = value.documentation as Record<string, unknown>;
    if (docs.readme !== undefined) add(docs.readme);
    if (docs.changelog !== undefined) add(docs.changelog);
    if (docs.examples !== undefined) {
      if (!Array.isArray(docs.examples)) {
        throw new GitHubIntegrationError(
          'repository_file_invalid',
          'Documentation examples must be an array.',
        );
      }
      for (const example of docs.examples) add(example);
    }
  }
  if (
    value.installation &&
    typeof value.installation === 'object' &&
    !Array.isArray(value.installation)
  ) {
    const installation = value.installation as Record<string, unknown>;
    if (Array.isArray(installation.modes)) {
      for (const mode of installation.modes) {
        if (!mode || typeof mode !== 'object' || Array.isArray(mode)) continue;
        const files = (mode as Record<string, unknown>).files;
        if (files === undefined) continue;
        if (!Array.isArray(files)) {
          throw new GitHubIntegrationError(
            'repository_file_invalid',
            'Installation mode files must be an array.',
          );
        }
        for (const file of files) {
          if (!file || typeof file !== 'object' || Array.isArray(file)) {
            throw new GitHubIntegrationError(
              'repository_file_invalid',
              'Installation file declarations must be objects.',
            );
          }
          add((file as Record<string, unknown>).source);
        }
      }
    }
  }
  if (paths.length === 0 || paths.length > 100 || new Set(paths).size !== paths.length) {
    throw new GitHubIntegrationError(
      'manifest_path_invalid',
      'An asset must declare 1 to 100 unique source files.',
    );
  }
  return paths;
}

function joinManifestDirectory(manifestPath: string, assetPath: string): string {
  const directory = manifestPath.includes('/')
    ? manifestPath.slice(0, manifestPath.lastIndexOf('/'))
    : '';
  return directory ? `${directory}/${assetPath}` : assetPath;
}

export class GitHubPublicationSourceService {
  private readonly sourceProvider: RepositorySourceProvider<GitHubRepositorySourceContext>;
  private readonly connections: GitHubAccountConnectionService;
  private readonly now: () => Date;

  constructor(options: GitHubPublicationSourceServiceOptions) {
    this.sourceProvider =
      options.sourceProvider ??
      createGitHubRepositorySourceProvider({ appClient: options.appClient });
    this.connections = options.connections;
    this.now = options.now ?? (() => new Date());
  }

  async resolve(selection: PublicationSourceSelection): Promise<PublicationSourceSnapshot> {
    const manifestPaths = validatePaths(selection.manifestPaths);
    const requestedRef = validateRef(selection.ref);
    const connection = await this.connections.requireActiveConnection(
      selection.organizationId,
      selection.accountConnectionId,
    );
    const owner = selection.owner.trim();
    const name = selection.name.trim();
    const actorId = selection.actorId.trim();

    if (!owner || !name || !actorId) {
      throw new GitHubIntegrationError(
        'payload_invalid',
        'Repository owner, name and publishing actor are required.',
      );
    }

    // Resolve a mutable branch/tag/ref once through the provider adapter. All
    // subsequent reads use the immutable SHA returned by this boundary.
    const revision = await this.sourceProvider.resolveRevision({
      context: { installationId: connection.installationId },
      repository: { repositoryId: selection.repositoryId, owner, name },
      ref: requestedRef,
    });
    const repository = revision.repository;
    const commitSha = revision.commitSha;
    if (!shaPattern.test(commitSha)) {
      throw new GitHubIntegrationError(
        'repository_ref_not_found',
        'The source provider did not return a valid immutable commit SHA.',
      );
    }

    return {
      organizationId: connection.organizationId,
      accountConnectionId: connection.id,
      githubAccountId: connection.githubAccountId,
      accountType: connection.accountType,
      accountLogin: connection.accountLogin,
      repositoryId: repository.repositoryId,
      owner: repository.owner,
      name: repository.name,
      url: repository.url,
      requestedRef: revision.requestedRef,
      commitSha: commitSha.toLowerCase(),
      manifestPaths,
      actorId,
      capturedAt: this.now().toISOString(),
    };
  }

  /** Reads only the explicit manifest paths captured above, pinned to the immutable commit. */
  async readManifests(snapshot: PublicationSourceSnapshot): Promise<PublicationManifestFile[]> {
    const connection = await this.connections.requireActiveConnection(
      snapshot.organizationId,
      snapshot.accountConnectionId,
    );
    if (!shaPattern.test(snapshot.commitSha)) {
      throw new GitHubIntegrationError(
        'repository_ref_not_found',
        'The publication snapshot has an invalid commit SHA.',
      );
    }

    const repository = {
      repositoryId: snapshot.repositoryId,
      owner: snapshot.owner,
      name: snapshot.name,
      url: snapshot.url,
    };
    await this.sourceProvider.verifyRepository({
      context: { installationId: connection.installationId },
      repository,
    });

    const paths = validatePaths(snapshot.manifestPaths);
    const manifests: PublicationManifestFile[] = [];
    let totalBytes = 0;
    for (const path of paths) {
      const content = await this.sourceProvider.readFile({
        context: { installationId: connection.installationId },
        repository,
        commitSha: snapshot.commitSha,
        path,
      });
      const size = Buffer.byteLength(content, 'utf8');
      if (size > MAX_MANIFEST_FILE_BYTES) {
        throw new GitHubIntegrationError(
          'payload_too_large',
          `Manifest "${path}" exceeds the 1 MB per-manifest limit.`,
        );
      }
      totalBytes += size;
      if (totalBytes > MAX_PUBLICATION_MANIFEST_BYTES) {
        throw new GitHubIntegrationError(
          'payload_too_large',
          'The publication exceeds the 5 MB aggregate manifest limit.',
        );
      }
      manifests.push({ path, content });
    }
    return manifests;
  }

  /**
   * Resolves every declared source file at the immutable snapshot commit.
   * It never lists directories or scans repositories. Each file is explicitly
   * named by its manifest and receives a SHA-256 integrity digest.
   */
  async readAssetBundles(snapshot: PublicationSourceSnapshot): Promise<PublicationAssetBundle[]> {
    const manifests = await this.readManifests(snapshot);
    const connection = await this.connections.requireActiveConnection(
      snapshot.organizationId,
      snapshot.accountConnectionId,
    );
    const repository = {
      repositoryId: snapshot.repositoryId,
      owner: snapshot.owner,
      name: snapshot.name,
      url: snapshot.url,
    };
    await this.sourceProvider.verifyRepository({
      context: { installationId: connection.installationId },
      repository,
    });

    const declarations = manifests.map((manifestFile) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(manifestFile.content);
      } catch (error) {
        throw new GitHubIntegrationError(
          'repository_file_invalid',
          `Manifest "${manifestFile.path}" is not valid JSON.`,
          { cause: error },
        );
      }

      const manifest = validateAssetManifest(parsed, manifestFile.path);
      const paths = assetRelativePaths(manifest).map((assetPath) =>
        joinManifestDirectory(manifestFile.path, assetPath),
      );
      return { manifestPath: manifestFile.path, manifest, paths };
    });

    const referenceCount = declarations.reduce(
      (total, declaration) => total + declaration.paths.length,
      0,
    );
    if (referenceCount > MAX_PUBLICATION_FILE_REFERENCES) {
      throw new GitHubIntegrationError(
        'payload_too_large',
        `A publication may declare at most ${MAX_PUBLICATION_FILE_REFERENCES} ` +
          'source-file references.',
      );
    }

    const uniquePaths = [...new Set(declarations.flatMap((declaration) => declaration.paths))];
    let totalFileBytes = 0;
    let sizeLimitExceeded = false;
    const resolvedFiles = await mapWithConcurrency(
      uniquePaths,
      SOURCE_READ_CONCURRENCY,
      async (path) => {
        if (sizeLimitExceeded) {
          throw new GitHubIntegrationError(
            'payload_too_large',
            'The publication exceeds the 10 MB aggregate source-file limit.',
          );
        }
        const content = await this.sourceProvider.readFile({
          context: { installationId: connection.installationId },
          repository,
          commitSha: snapshot.commitSha,
          path,
        });
        const bytes = Buffer.from(content, 'utf8');
        if (bytes.byteLength > MAX_ASSET_FILE_BYTES) {
          throw new GitHubIntegrationError(
            'payload_too_large',
            `Declared source file "${path}" exceeds the 2 MB per-file limit.`,
          );
        }
        totalFileBytes += bytes.byteLength;
        if (totalFileBytes > MAX_PUBLICATION_FILE_BYTES) {
          sizeLimitExceeded = true;
          throw new GitHubIntegrationError(
            'payload_too_large',
            'The publication exceeds the 10 MB aggregate source-file limit.',
          );
        }
        return {
          path,
          content,
          size: bytes.byteLength,
          integrity: `sha256-${createHash('sha256').update(bytes).digest('base64')}`,
        };
      },
    );

    const filesByPath = new Map(resolvedFiles.map((file) => [file.path, file]));
    return declarations.map((declaration) => ({
      manifestPath: declaration.manifestPath,
      manifest: declaration.manifest,
      files: declaration.paths.map((path) => filesByPath.get(path)!),
    }));
  }
}
