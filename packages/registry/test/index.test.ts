import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { AssetManifest, ProjectConfiguration } from '@simplify-dev/schemas';

import { DependencyResolver } from '../src/resolver/index.js';
import {
  validateAssetManifest,
  validateRegistryIndex,
  type RegistryAssetSummary,
} from '../src/index.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const registryRoot = join(__dirname, '..', '..', '..', 'registry');

function readJsonFile(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function computeIntegrity(path: string): string {
  return `sha256-${createHash('sha256').update(readFileSync(path)).digest('base64')}`;
}

const assetPaths = [
  'ui/button/@1.0.0/asset.json',
  'ui/input/@1.0.0/asset.json',
  'blocks/agent-chat/@1.0.0/asset.json',
  'logic/chat-controller/@1.0.0/asset.json',
  'logic/conversation-state-management/@1.0.0/asset.json',
  'integrations/vercel-ai/@1.0.0/asset.json',
  'integrations/postgresql/@1.0.0/asset.json',
  'recipes/agent-chat-postgres/@1.0.0/asset.json',
] as const;

const referenceAssetPaths = new Map<string, string>([
  ['ui/button', 'ui/button/@1.0.0/asset.json'],
  ['ui/input', 'ui/input/@1.0.0/asset.json'],
  ['blocks/agent-chat', 'blocks/agent-chat/@1.0.0/asset.json'],
  ['logic/chat-controller', 'logic/chat-controller/@1.0.0/asset.json'],
  [
    'logic/conversation-state-management',
    'logic/conversation-state-management/@1.0.0/asset.json',
  ],
  ['integrations/vercel-ai', 'integrations/vercel-ai/@1.0.0/asset.json'],
  ['integrations/postgresql', 'integrations/postgresql/@1.0.0/asset.json'],
  ['recipes/agent-chat-postgres', 'recipes/agent-chat-postgres/@1.0.0/asset.json'],
]);

const projectConfiguration: ProjectConfiguration = {
  schemaVersion: 1,
  packageManager: 'pnpm',
  installation: {
    defaultMode: 'source',
    paths: {
      ui: 'src/components/ui',
      blocks: 'src/components/blocks',
      logic: 'src/lib',
      integrations: 'src/integrations',
      hooks: 'src/hooks',
      styles: 'src/styles',
    },
  },
};

const expectedIntegrity: Record<string, string> = {
  'ui/button': 'sha256-tY7wVN1CLGIg53ZliyYbZt+rxMNa9ICV57WRNYSAecA=',
};

const requiredAssetFields = [
  'schemaVersion',
  'id',
  'category',
  'name',
  'description',
  'version',
  'publisher',
  'status',
  'license',
  'targets',
  'implementations',
] as const;

const requiredIndexAssetFields = [
  'id',
  'name',
  'category',
  'version',
  'status',
  'targets',
] as const;

describe('registry index', () => {
  it('loads and validates as a RegistryIndex document', () => {
    const index = readJsonFile(join(registryRoot, 'index.json'));
    const result = validateRegistryIndex(index);
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.value).toBeDefined();
  });

  it('contains the official assets across all categories', () => {
    const index = readJsonFile(join(registryRoot, 'index.json'));
    const result = validateRegistryIndex(index);
    expect(result.valid).toBe(true);

    const assets = result.value!.assets as readonly RegistryAssetSummary[];
    expect(assets.length).toBeGreaterThanOrEqual(38);

    const categories = new Set(assets.map((a) => a.category));
    expect([...categories].sort()).toEqual(
      ['ui', 'blocks', 'logic', 'integrations', 'recipes', 'templates'].sort(),
    );

    const wellKnown = [
      'ui/button',
      'blocks/agent-chat',
      'logic/chat-controller',
      'integrations/vercel-ai',
      'integrations/postgresql',
      'recipes/agent-chat-postgres',
    ];
    const ids = new Set(assets.map((a) => a.id));
    for (const id of wellKnown) {
      expect(ids.has(id)).toBe(true);
    }

    expect(result.value!.libraries.length).toBeGreaterThanOrEqual(1);
  });

  it('has required fields on every index asset entry', () => {
    const index = readJsonFile(join(registryRoot, 'index.json'));
    const result = validateRegistryIndex(index);
    expect(result.valid).toBe(true);

    const assets = result.value!.assets as readonly RegistryAssetSummary[];
    for (const asset of assets) {
      for (const field of requiredIndexAssetFields) {
        expect(asset).toHaveProperty(field);
      }
      expect(asset.status).toBe('official');
    }
  });
});

describe('asset manifests', () => {
  for (const relative of assetPaths) {
    const id = relative.split('/')[0] + '/' + relative.split('/')[1];
    const path = join(registryRoot, relative);

    it(`validates the ${id} manifest`, () => {
      const manifest = readJsonFile(path);
      const result = validateAssetManifest(manifest);
      expect(result.valid).toBe(true);
      expect(result.issues).toHaveLength(0);
      if (id === 'recipes/agent-chat-postgres') {
        expect(result.value?.composition?.components).toHaveLength(5);
        expect(result.value?.composition?.bindings).toHaveLength(5);
        expect(result.value?.recipeDocumentation?.security).toContain('credentials');
      }
    });

    it(`has all required fields for ${id}`, () => {
      const manifest = readJsonFile(path) as Record<string, unknown>;
      for (const field of requiredAssetFields) {
        expect(manifest).toHaveProperty(field);
      }
    });

    it(`asset id category matches declared category for ${id}`, () => {
      const manifest = readJsonFile(path) as Record<string, string>;
      expect(manifest.id.split('/')[0]).toBe(manifest.category);
    });
  }

  it('exposes registry schema and entry types', () => {
    expect(validateRegistryIndex).toBeDefined();
    expect(validateAssetManifest).toBeDefined();
  });
});

describe('integrity hash verification', () => {
  for (const relative of assetPaths) {
    const id = relative.split('/')[0] + '/' + relative.split('/')[1];
    const path = join(registryRoot, relative);

    it(`computes a valid sha256 integrity hash for ${id}`, () => {
      const integrity = computeIntegrity(path);
      expect(/^sha256-[A-Za-z0-9+/]+={0,2}$/.test(integrity)).toBe(true);
    });
  }

  it('includes every manifest-declared source, documentation and preview file', () => {
    for (const relative of assetPaths) {
      const manifestPath = join(registryRoot, relative);
      const manifest = readJsonFile(manifestPath) as AssetManifest;
      const declaredFiles = [
        ...manifest.implementations
          .filter((implementation) => implementation.mode === 'source')
          .map((implementation) => implementation.entry),
        ...(manifest.installation?.modes.flatMap((mode) =>
          (mode.files ?? []).map((file) => file.source),
        ) ?? []),
        ...(manifest.documentation?.readme ? [manifest.documentation.readme] : []),
        ...(manifest.documentation?.examples ?? []),
        ...(manifest.documentation?.changelog ? [manifest.documentation.changelog] : []),
        ...(manifest.preview?.entry ? [manifest.preview.entry] : []),
      ];

      for (const declaredFile of new Set(declaredFiles)) {
        expect(
          existsSync(join(dirname(manifestPath), declaredFile)),
          `${manifest.id} is missing declared file ${declaredFile}`,
        ).toBe(true);
      }
    }
  });

  it(
    'resolves the complete reference recipe and all independently installable assets',
    async () => {
      const resolver = new DependencyResolver(
        async (id, version) => {
          const relative = referenceAssetPaths.get(id);
          if (!relative) return undefined;
          const manifest = readJsonFile(join(registryRoot, relative)) as AssetManifest;
          return version && manifest.version !== version ? undefined : manifest;
        },
        {
          listVersions: async (id) => (referenceAssetPaths.has(id) ? ['1.0.0'] : []),
        },
      );

      const result = await resolver.resolve(
        ['recipes/agent-chat-postgres'],
        projectConfiguration,
      );
      const resolvedIds = new Set(result.assets.map((asset) => asset.id));
      expect(resolvedIds).toEqual(
        new Set([
          'recipes/agent-chat-postgres',
          'blocks/agent-chat',
          'ui/button',
          'ui/input',
          'logic/chat-controller',
          'logic/conversation-state-management',
          'integrations/postgresql',
          'integrations/vercel-ai',
        ]),
      );

      const packageNames = new Set(result.packageDependencies.map((dependency) => dependency.name));
      expect(packageNames).toContain('react');
      expect(packageNames).toContain('pg');
      expect(packageNames).toContain('ai');
      expect(result.fileMappings.length).toBeGreaterThanOrEqual(10);

      const graph = await resolver.resolveAssetGraph(
        'recipes/agent-chat-postgres',
        '1.0.0',
      );
      expect(resolver.detectCycles(graph)).toBe(false);
      expect(graph.nodes).toHaveLength(8);
      expect(graph.edges).toContainEqual({
        from: 'recipes/agent-chat-postgres',
        to: 'integrations/vercel-ai',
        versionConstraint: '^1.0.0',
      });
    },
  );

  it('verifies a recorded integrity hash matches the file', () => {
    const path = join(registryRoot, 'ui/button/@1.0.0/asset.json');
    const integrity = computeIntegrity(path);
    expect(integrity).toBe(expectedIntegrity['ui/button']);
  });

  it('is deterministic across recomputation', () => {
    const path = join(registryRoot, 'logic/chat-controller/@1.0.0/asset.json');
    expect(computeIntegrity(path)).toBe(computeIntegrity(path));
  });
});
