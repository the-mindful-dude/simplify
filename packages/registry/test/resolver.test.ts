import { describe, expect, it } from 'vitest';

import {
  DependencyResolver,
  createDependencyResolver,
  ResolutionError,
  type AssetManifestLoader,
  type Conflict,
  type DependencyGraph,
} from '../src/resolver/index.js';
import type { AssetManifest, ProjectConfiguration } from '@simplify-dev/schemas';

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

function createAssetManifest(overrides: Partial<AssetManifest>): AssetManifest {
  const base: AssetManifest = {
    schemaVersion: 1,
    id: 'ui/button',
    category: 'ui',
    name: 'Button',
    description: 'An accessible button primitive.',
    version: '1.0.0',
    publisher: 'simplify.dev',
    status: 'official',
    license: 'MIT',
    targets: [{ language: 'typescript', framework: 'react' }],
    implementations: [
      {
        id: 'react',
        target: { language: 'typescript', framework: 'react' },
        mode: 'source',
        entry: 'src/button.tsx',
      },
    ],
    installation: {
      modes: [
        {
          mode: 'source',
          files: [{ source: 'src/button.tsx', target: 'src/components/ui/button.tsx' }],
        },
      ],
    },
  };
  return { ...base, ...overrides } as AssetManifest;
}

function createLoader(assets: Record<string, AssetManifest>): AssetManifestLoader {
  return async (id: string): Promise<AssetManifest | undefined> => assets[id] ?? undefined;
}

describe('DependencyResolver', () => {
  describe('resolve', () => {
    it('resolves required recipe components and explicitly bound optional providers', async () => {
      const recipe = createAssetManifest({
        id: 'recipes/chat-stack',
        category: 'recipes',
        installation: { modes: [{ mode: 'source' }] },
        composition: {
          purpose: 'Compose a chat experience.',
          outcome: 'A chat interface with persistence.',
          audience: 'Application developers.',
          components: [
            {
              id: 'blocks/chat-ui',
              version: '^1.0.0',
              role: 'interface',
              order: 0,
              provides: ['chat-ui'],
            },
            {
              id: 'integrations/storage',
              version: '^2.0.0',
              role: 'persistence',
              order: 1,
              optional: true,
              provides: ['persistence'],
            },
          ],
          bindings: [
            {
              capability: 'persistence',
              consumer: 'blocks/chat-ui',
              provider: 'integrations/storage',
            },
          ],
          alternatives: [],
          configuration: [],
          setup: [],
        },
      });
      const chat = createAssetManifest({
        id: 'blocks/chat-ui',
        category: 'blocks',
        version: '1.4.0',
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/chat.tsx', target: 'src/components/chat.tsx' }],
            },
          ],
        },
      });
      const storage = createAssetManifest({
        id: 'integrations/storage',
        category: 'integrations',
        version: '2.1.0',
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/storage.ts', target: 'src/integrations/storage.ts' }],
            },
          ],
        },
      });
      const resolver = new DependencyResolver(
        createLoader({
          'recipes/chat-stack': recipe,
          'blocks/chat-ui': chat,
          'integrations/storage': storage,
        }),
      );

      const result = await resolver.resolve(['recipes/chat-stack'], projectConfiguration);
      const graph = await resolver.resolveAssetGraph('recipes/chat-stack', '1.0.0');

      expect(result.assets.map((asset) => asset.id)).toEqual([
        'blocks/chat-ui',
        'integrations/storage',
        'recipes/chat-stack',
      ]);
      expect(result.fileMappings.map((file) => file.assetId)).toEqual([
        'blocks/chat-ui',
        'integrations/storage',
      ]);
      expect(graph.edges).toEqual(
        expect.arrayContaining([
          {
            from: 'recipes/chat-stack',
            to: 'blocks/chat-ui',
            versionConstraint: '^1.0.0',
          },
          {
            from: 'recipes/chat-stack',
            to: 'integrations/storage',
            versionConstraint: '^2.0.0',
          },
        ]),
      );
    });

    it('detects cycles that pass through recipe composition components', async () => {
      const recipe = createAssetManifest({
        id: 'recipes/cyclic-stack',
        category: 'recipes',
        installation: { modes: [{ mode: 'source' }] },
        composition: {
          purpose: 'A cyclic test composition.',
          outcome: 'A cycle must be rejected.',
          audience: 'Registry maintainers.',
          components: [{ id: 'blocks/bridge', version: '1.0.0', role: 'bridge', order: 0 }],
          bindings: [],
          alternatives: [],
          configuration: [],
          setup: [],
        },
      });
      const bridge = createAssetManifest({
        id: 'blocks/bridge',
        category: 'blocks',
        dependencies: {
          registry: [{ id: 'recipes/cyclic-stack', version: '1.0.0' }],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        createLoader({ 'recipes/cyclic-stack': recipe, 'blocks/bridge': bridge }),
      );

      await expect(
        resolver.resolve(['recipes/cyclic-stack'], projectConfiguration),
      ).rejects.toMatchObject({ code: 'CYCLE_DETECTED' });
    });

    it('includes optional consumers explicitly selected by capability bindings', async () => {
      const recipe = createAssetManifest({
        id: 'recipes/optional-consumer-stack',
        category: 'recipes',
        installation: { modes: [{ mode: 'source' }] },
        composition: {
          purpose: 'Compose an optional chat consumer.',
          outcome: 'A chat consumer connected to storage.',
          audience: 'Application developers.',
          components: [
            {
              id: 'integrations/storage',
              version: '1.0.0',
              role: 'provider',
              order: 0,
              provides: ['persistence'],
            },
            {
              id: 'blocks/optional-chat',
              version: '1.0.0',
              role: 'consumer',
              order: 1,
              optional: true,
              requires: ['persistence'],
            },
          ],
          bindings: [
            {
              capability: 'persistence',
              consumer: 'blocks/optional-chat',
              provider: 'integrations/storage',
            },
          ],
          alternatives: [],
          configuration: [],
          setup: [],
        },
      });
      const storageId = 'integrations/storage';
      const chatId = 'blocks/optional-chat';
      const storage = createAssetManifest({
        id: storageId,
        category: 'integrations',
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/storage.ts', target: 'src/integrations/storage.ts' }],
            },
          ],
        },
      });
      const chat = createAssetManifest({
        id: chatId,
        category: 'blocks',
        installation: {
          modes: [
            {
              mode: 'source',
              files: [
                { source: 'src/chat.tsx', target: 'src/components/blocks/optional-chat.tsx' },
              ],
            },
          ],
        },
      });
      const resolver = new DependencyResolver(
        createLoader({
          'recipes/optional-consumer-stack': recipe,
          'integrations/storage': storage,
          'blocks/optional-chat': chat,
        }),
      );

      const result = await resolver.resolve(
        ['recipes/optional-consumer-stack'],
        projectConfiguration,
      );

      expect(result.assets.map((asset) => asset.id)).toContain('blocks/optional-chat');
      expect(result.assets.map((asset) => asset.id)).toContain('integrations/storage');
    });

    it('does not install optional recipe components unless a binding selects them', async () => {
      const recipe = createAssetManifest({
        id: 'recipes/optional-stack',
        category: 'recipes',
        installation: { modes: [{ mode: 'source' }] },
        composition: {
          purpose: 'Compose an optional adapter.',
          outcome: 'A base implementation.',
          audience: 'Application developers.',
          components: [
            { id: 'logic/base', version: '1.0.0', role: 'runtime', order: 0 },
            {
              id: 'integrations/optional',
              version: '1.0.0',
              role: 'adapter',
              order: 1,
              optional: true,
            },
          ],
          bindings: [],
          alternatives: [],
          configuration: [],
          setup: [],
        },
      });
      const base = createAssetManifest({
        id: 'logic/base',
        category: 'logic',
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        createLoader({ 'recipes/optional-stack': recipe, 'logic/base': base }),
      );

      const result = await resolver.resolve(['recipes/optional-stack'], projectConfiguration);

      expect(result.assets.map((asset) => asset.id)).toContain('logic/base');
      expect(result.assets.map((asset) => asset.id)).not.toContain('integrations/optional');
    });

    it('selects the newest published version satisfying a dependency range', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: { registry: [{ id: '@publisher/logic/utils', version: '^1.2.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const selected = createAssetManifest({
        id: 'logic/utils',
        category: 'logic',
        version: '1.8.0',
        publisher: 'publisher',
        installation: {
          modes: [
            { mode: 'source', files: [{ source: 'src/utils.ts', target: 'src/lib/utils.ts' }] },
          ],
        },
      });
      const loaded: string[] = [];
      const resolver = new DependencyResolver(
        async (id, version) => {
          loaded.push(`${id}@${version ?? 'latest'}`);
          if (id === 'blocks/root') return root;
          if (id === '@publisher/logic/utils' && version === '1.8.0') return selected;
          return undefined;
        },
        {
          listVersions: async (id) =>
            id === '@publisher/logic/utils' ? ['2.0.0', '1.8.0', '1.2.0', '1.1.9'] : [],
        },
      );

      const result = await resolver.resolve(['blocks/root'], projectConfiguration);

      expect(loaded).toContain('@publisher/logic/utils@1.8.0');
      expect(result.assets).toContainEqual({
        id: '@publisher/logic/utils',
        version: '1.8.0',
        category: 'logic',
      });
      expect(
        result.fileMappings.some((mapping) => mapping.assetId === '@publisher/logic/utils'),
      ).toBe(true);
    });

    it('rejects a manifest returned for a different publisher-qualified identity', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: {
          registry: [{ id: '@trusted/logic/shared', version: '^1.0.0' }],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const wrongPublisher = createAssetManifest({
        id: 'logic/shared',
        category: 'logic',
        publisher: 'untrusted',
        version: '1.2.0',
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        async (id) => (id === 'blocks/root' ? root : wrongPublisher),
        { listVersions: async () => ['1.2.0'] },
      );

      await expect(resolver.resolve(['blocks/root'], projectConfiguration)).rejects.toMatchObject({
        code: 'ASSET_IDENTITY_MISMATCH',
        details: {
          requestedReference: '@trusted/logic/shared',
          actualPublisher: 'untrusted',
        },
      });
    });

    it('supports SemVer disjunctions and selects the highest matching branch', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: { registry: [{ id: 'logic/utils', version: '^1.0.0 || ^2.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        async (id, version) => {
          if (id === 'blocks/root') return root;
          if (id === 'logic/utils' && version) {
            return createAssetManifest({ id, category: 'logic', version });
          }
          return undefined;
        },
        { listVersions: async (id) => (id === 'logic/utils' ? ['3.0.0', '2.4.1', '1.9.0'] : []) },
      );

      const result = await resolver.resolve(['blocks/root'], projectConfiguration);

      expect(result.assets).toContainEqual({
        id: 'logic/utils',
        version: '2.4.1',
        category: 'logic',
      });
    });

    it('supports wildcard and hyphen version ranges', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: { registry: [{ id: 'logic/utils', version: '1.2.0 - 1.3.x' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        async (id, version) => {
          if (id === 'blocks/root') return root;
          if (id === 'logic/utils' && version) {
            return createAssetManifest({ id, category: 'logic', version });
          }
          return undefined;
        },
        {
          listVersions: async (id) =>
            id === 'logic/utils' ? ['1.4.0', '1.3.8', '1.2.9', '1.1.9'] : [],
        },
      );

      const result = await resolver.resolve(['blocks/root'], projectConfiguration);

      expect(result.assets).toContainEqual({
        id: 'logic/utils',
        version: '1.3.8',
        category: 'logic',
      });
    });

    it('handles prerelease ranges without treating prereleases as stable', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: {
          registry: [{ id: 'logic/utils', version: '>=2.0.0-beta.1 <2.0.0' }],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        async (id, version) => {
          if (id === 'blocks/root') return root;
          if (id === 'logic/utils' && version) {
            return createAssetManifest({ id, category: 'logic', version });
          }
          return undefined;
        },
        {
          listVersions: async (id) =>
            id === 'logic/utils' ? ['2.0.0', '2.0.0-beta.3', '2.0.0-beta.2', '1.9.9'] : [],
        },
      );

      const result = await resolver.resolve(['blocks/root'], projectConfiguration);

      expect(result.assets).toContainEqual({
        id: 'logic/utils',
        version: '2.0.0-beta.3',
        category: 'logic',
      });
    });

    it('rejects contradictory exact and comparator constraints', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: {
          registry: [{ id: 'logic/utils', version: '1.0.0 >=2.0.0' }],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        async (id) => (id === 'blocks/root' ? root : undefined),
        { listVersions: async () => ['3.0.0', '2.0.0', '1.0.0'] },
      );

      await expect(resolver.resolve(['blocks/root'], projectConfiguration)).rejects.toMatchObject({
        code: 'VERSION_NOT_FOUND',
      });
    });

    it('rejects a dependency when no published version satisfies its range', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        dependencies: { registry: [{ id: 'logic/utils', version: '^3.0.0' }] },
      });
      const resolver = new DependencyResolver(
        async (id) => (id === 'blocks/root' ? root : undefined),
        { listVersions: async () => ['2.1.0', '2.0.0', '1.9.0'] },
      );

      await expect(resolver.resolve(['blocks/root'], projectConfiguration)).rejects.toMatchObject({
        code: 'VERSION_NOT_FOUND',
      });
    });

    it('rejects incompatible constraints on an already selected dependency', async () => {
      const shared = createAssetManifest({
        id: 'logic/utils',
        category: 'logic',
        version: '1.8.0',
        installation: { modes: [{ mode: 'source' }] },
      });
      const first = createAssetManifest({
        id: 'blocks/first',
        category: 'blocks',
        dependencies: { registry: [{ id: 'logic/utils', version: '^1.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const second = createAssetManifest({
        id: 'blocks/second',
        category: 'blocks',
        dependencies: { registry: [{ id: 'logic/utils', version: '^2.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const root = createAssetManifest({
        id: 'recipes/root',
        category: 'recipes',
        dependencies: {
          registry: [
            { id: 'blocks/first', version: '^1.0.0' },
            { id: 'blocks/second', version: '^1.0.0' },
          ],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const assets: Record<string, AssetManifest> = {
        'recipes/root': root,
        'blocks/first': first,
        'blocks/second': second,
        'logic/utils': shared,
      };
      const resolver = new DependencyResolver(async (id) => assets[id], {
        listVersions: async (id) =>
          id === 'logic/utils' ? ['2.0.0', '1.8.0', '1.0.0'] : ['1.0.0'],
      });

      await expect(resolver.resolve(['recipes/root'], projectConfiguration)).rejects.toMatchObject({
        code: 'VERSION_CONFLICT',
      });
    });

    it('backtracks to a lower version when dependency constraints overlap', async () => {
      const root = createAssetManifest({
        id: 'recipes/root',
        category: 'recipes',
        dependencies: {
          registry: [
            { id: 'blocks/first', version: '^1.0.0' },
            { id: 'blocks/second', version: '^1.0.0' },
          ],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const first = createAssetManifest({
        id: 'blocks/first',
        category: 'blocks',
        dependencies: { registry: [{ id: 'logic/utils', version: '^1.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const second = createAssetManifest({
        id: 'blocks/second',
        category: 'blocks',
        dependencies: {
          registry: [{ id: 'logic/utils', version: '>=1.0.0 <1.7.0' }],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = createDependencyResolver(
        async (id, version) => {
          if (id === 'recipes/root') return root;
          if (id === 'blocks/first') return first;
          if (id === 'blocks/second') return second;
          if (id === 'logic/utils' && version) {
            return createAssetManifest({
              id: 'logic/utils',
              category: 'logic',
              version,
              installation: { modes: [{ mode: 'source' }] },
            });
          }
          return undefined;
        },
        {
          listVersions: async (id) =>
            id === 'logic/utils' ? ['1.8.0', '1.6.0', '1.0.0'] : ['1.0.0'],
        },
      );

      const result = await resolver.resolve(['recipes/root'], projectConfiguration);

      expect(result.assets).toContainEqual({
        id: 'logic/utils',
        version: '1.6.0',
        category: 'logic',
      });
    });

    it('resolves a single asset without dependencies', async () => {
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
      });
      const resolver = new DependencyResolver(createLoader({ 'ui/button': button }));

      const result = await resolver.resolve(['ui/button'], projectConfiguration);

      expect(result.assets).toEqual([{ id: 'ui/button', version: '1.0.0', category: 'ui' }]);
      expect(result.registryDependencies).toEqual([]);
      expect(result.packageDependencies).toEqual([]);
      expect(result.installationModes).toEqual([{ assetId: 'ui/button', mode: 'source' }]);
      expect(result.fileMappings).toEqual([
        {
          source: 'src/button.tsx',
          target: 'src/components/ui/button.tsx',
          assetId: 'ui/button',
        },
      ]);
      expect(result.environmentVariables).toEqual([]);
      expect(result.configurationChanges).toEqual([]);
    });

    it('resolves nested dependencies (A depends on B depends on C)', async () => {
      const utils = createAssetManifest({
        id: 'logic/utils',
        category: 'logic',
        version: '1.0.0',
        installation: {
          modes: [
            { mode: 'source', files: [{ source: 'src/utils.tsx', target: 'src/lib/utils.tsx' }] },
          ],
        },
      });
      const card = createAssetManifest({
        id: 'blocks/card',
        category: 'blocks',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'logic/utils', version: '^1.0.0' }],
        },
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/card.tsx', target: 'src/components/blocks/card.tsx' }],
            },
          ],
        },
      });
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'blocks/card', version: '^1.0.0' }],
        },
      });

      const resolver = new DependencyResolver(
        createLoader({ 'logic/utils': utils, 'blocks/card': card, 'ui/button': button }),
      );

      const result = await resolver.resolve(['ui/button'], projectConfiguration);

      expect(result.assets.map((asset) => `${asset.id}@${asset.version}`).sort()).toEqual([
        'blocks/card@1.0.0',
        'logic/utils@1.0.0',
        'ui/button@1.0.0',
      ]);
      expect(result.registryDependencies.map((dep) => `${dep.id}@${dep.version}`).sort()).toEqual([
        'blocks/card@^1.0.0',
        'logic/utils@^1.0.0',
      ]);
    });

    it('includes package dependencies', async () => {
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        dependencies: {
          packages: [{ name: 'radix-ui', version: '^1.0.0', kind: 'runtime' }],
        },
      });
      const resolver = new DependencyResolver(createLoader({ 'ui/button': button }));

      const result = await resolver.resolve(['ui/button'], projectConfiguration);

      expect(result.packageDependencies).toEqual([
        { name: 'radix-ui', version: '^1.0.0', kind: 'runtime' },
      ]);
    });

    it('collects environment variables and configuration changes', async () => {
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        installation: {
          modes: [
            {
              mode: 'source',
              environment: [
                {
                  name: 'BUTTON_API_KEY',
                  description: 'API key for the button service.',
                  required: true,
                  secret: true,
                },
              ],
              configuration: [
                {
                  file: 'simplify.config.json',
                  format: 'json',
                  operation: 'merge',
                  data: { button: { enabled: true } },
                },
              ],
            },
          ],
        },
      });
      const resolver = new DependencyResolver(createLoader({ 'ui/button': button }));

      const result = await resolver.resolve(['ui/button'], projectConfiguration);

      expect(result.environmentVariables).toHaveLength(1);
      expect(result.environmentVariables[0]?.name).toBe('BUTTON_API_KEY');
      expect(result.configurationChanges).toHaveLength(1);
      expect(result.configurationChanges[0]?.file).toBe('simplify.config.json');
    });

    it('is deterministic for the same input', async () => {
      const utils = createAssetManifest({
        id: 'logic/utils',
        category: 'logic',
        version: '1.0.0',
        installation: {
          modes: [
            { mode: 'source', files: [{ source: 'src/utils.tsx', target: 'src/lib/utils.tsx' }] },
          ],
        },
      });
      const card = createAssetManifest({
        id: 'blocks/card',
        category: 'blocks',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'logic/utils', version: '^1.0.0' }],
        },
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/card.tsx', target: 'src/components/blocks/card.tsx' }],
            },
          ],
        },
      });
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'blocks/card', version: '^1.0.0' }],
        },
      });
      const loader = createLoader({
        'logic/utils': utils,
        'blocks/card': card,
        'ui/button': button,
      });

      const resolver = new DependencyResolver(loader);
      const first = await resolver.resolve(['ui/button'], projectConfiguration);
      const second = await resolver.resolve(['ui/button'], projectConfiguration);

      expect(JSON.stringify(first)).toEqual(JSON.stringify(second));
    });
  });

  describe('errors', () => {
    it('rejects a missing registry dependency', async () => {
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'logic/missing', version: '^1.0.0' }],
        },
      });
      const resolver = new DependencyResolver(createLoader({ 'ui/button': button }));

      await expect(resolver.resolve(['ui/button'], projectConfiguration)).rejects.toBeInstanceOf(
        ResolutionError,
      );
    });

    it('rejects duplicate file targets across assets', async () => {
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/a.tsx', target: 'src/shared.tsx' }],
            },
          ],
        },
      });
      const card = createAssetManifest({
        id: 'blocks/card',
        category: 'blocks',
        version: '1.0.0',
        installation: {
          modes: [
            {
              mode: 'source',
              files: [{ source: 'src/b.tsx', target: 'src/shared.tsx' }],
            },
          ],
        },
      });
      const resolver = new DependencyResolver(
        createLoader({ 'ui/button': button, 'blocks/card': card }),
      );

      await expect(
        resolver.resolve(['ui/button', 'blocks/card'], projectConfiguration),
      ).rejects.toBeInstanceOf(ResolutionError);
    });
  });

  describe('resolveAssetGraph', () => {
    it('builds the full dependency graph for a single asset', async () => {
      const utils = createAssetManifest({
        id: 'logic/utils',
        category: 'logic',
        version: '1.0.0',
      });
      const card = createAssetManifest({
        id: 'blocks/card',
        category: 'blocks',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'logic/utils', version: '^1.0.0' }],
        },
      });
      const button = createAssetManifest({
        id: 'ui/button',
        category: 'ui',
        version: '1.0.0',
        dependencies: {
          registry: [{ id: 'blocks/card', version: '^1.0.0' }],
        },
      });
      const resolver = new DependencyResolver(
        createLoader({ 'logic/utils': utils, 'blocks/card': card, 'ui/button': button }),
      );

      const graph = await resolver.resolveAssetGraph('ui/button', '1.0.0');

      expect(graph.nodes.map((node) => node.id).sort()).toEqual([
        'blocks/card',
        'logic/utils',
        'ui/button',
      ]);
      expect(graph.edges).toContainEqual({
        from: 'ui/button',
        to: 'blocks/card',
        versionConstraint: '^1.0.0',
      });
      expect(graph.edges).toContainEqual({
        from: 'blocks/card',
        to: 'logic/utils',
        versionConstraint: '^1.0.0',
      });
    });

    it('backtracks to a version satisfying constraints from every dependency path', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        version: '1.0.0',
        dependencies: {
          registry: [
            { id: 'blocks/left', version: '^1.0.0' },
            { id: 'blocks/right', version: '^1.0.0' },
          ],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const left = createAssetManifest({
        id: 'blocks/left',
        category: 'blocks',
        version: '1.0.0',
        dependencies: { registry: [{ id: 'logic/shared', version: '>=1.0.0 <2.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const right = createAssetManifest({
        id: 'blocks/right',
        category: 'blocks',
        version: '1.0.0',
        dependencies: { registry: [{ id: 'logic/shared', version: '>=1.6.0 <1.8.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const shared = createAssetManifest({
        id: 'logic/shared',
        category: 'logic',
        version: '1.7.9',
        installation: { modes: [{ mode: 'source' }] },
      });
      const manifests: Record<string, AssetManifest> = {
        'blocks/root@1.0.0': root,
        'blocks/left@1.0.0': left,
        'blocks/right@1.0.0': right,
        'logic/shared@1.7.9': shared,
      };
      const loaded: string[] = [];
      const resolver = new DependencyResolver(
        async (id, version) => {
          loaded.push(`${id}@${version ?? 'latest'}`);
          return manifests[`${id}@${version ?? 'latest'}`];
        },
        {
          listVersions: async (id) => {
            if (id === 'logic/shared') return ['1.9.0', '1.7.9', '1.5.0'];
            return ['1.0.0'];
          },
        },
      );

      const graph = await resolver.resolveAssetGraph('blocks/root', '1.0.0');

      expect(graph.nodes).toContainEqual({ id: 'logic/shared', version: '1.7.9' });
      expect(graph.edges).toContainEqual({
        from: 'blocks/left',
        to: 'logic/shared',
        versionConstraint: '>=1.0.0 <2.0.0',
      });
      expect(graph.edges).toContainEqual({
        from: 'blocks/right',
        to: 'logic/shared',
        versionConstraint: '>=1.6.0 <1.8.0',
      });
      expect(loaded).toContain('logic/shared@1.7.9');
    });

    it('rejects a graph when dependency paths have no common published version', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        version: '1.0.0',
        dependencies: {
          registry: [
            { id: 'blocks/left', version: '^1.0.0' },
            { id: 'blocks/right', version: '^1.0.0' },
          ],
        },
        installation: { modes: [{ mode: 'source' }] },
      });
      const left = createAssetManifest({
        id: 'blocks/left',
        category: 'blocks',
        version: '1.0.0',
        dependencies: { registry: [{ id: 'logic/shared', version: '^1.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const right = createAssetManifest({
        id: 'blocks/right',
        category: 'blocks',
        version: '1.0.0',
        dependencies: { registry: [{ id: 'logic/shared', version: '^2.0.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const sharedV1 = createAssetManifest({
        id: 'logic/shared',
        category: 'logic',
        version: '1.5.0',
        installation: { modes: [{ mode: 'source' }] },
      });
      const sharedV2 = createAssetManifest({
        id: 'logic/shared',
        category: 'logic',
        version: '2.0.0',
        installation: { modes: [{ mode: 'source' }] },
      });
      const manifests: Record<string, AssetManifest> = {
        'blocks/root@1.0.0': root,
        'blocks/left@1.0.0': left,
        'blocks/right@1.0.0': right,
        'logic/shared@1.5.0': sharedV1,
        'logic/shared@2.0.0': sharedV2,
      };
      const resolver = new DependencyResolver(
        async (id, version) => manifests[`${id}@${version ?? 'latest'}`],
        {
          listVersions: async (id) => {
            if (id === 'logic/shared') return ['2.0.0', '1.5.0'];
            return ['1.0.0'];
          },
        },
      );

      await expect(resolver.resolveAssetGraph('blocks/root', '1.0.0')).rejects.toMatchObject({
        code: 'VERSION_CONFLICT',
      });
    });

    it('includes dependencies declared by the selected installation mode', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        version: '1.0.0',
        dependencies: { registry: [] },
        installation: {
          modes: [
            {
              mode: 'source',
              dependencies: { registry: [{ id: 'logic/source-only', version: '^1.0.0' }] },
            },
          ],
        },
      });
      const dependency = createAssetManifest({
        id: 'logic/source-only',
        category: 'logic',
        version: '1.2.0',
        installation: { modes: [{ mode: 'source' }] },
      });
      const resolver = new DependencyResolver(
        async (id, version) => {
          if (id === 'blocks/root' && version === '1.0.0') return root;
          if (id === 'logic/source-only' && version === '1.2.0') return dependency;
          return undefined;
        },
        { listVersions: async (id) => (id === 'logic/source-only' ? ['1.2.0'] : []) },
      );

      const graph = await resolver.resolveAssetGraph('blocks/root', '1.0.0');

      expect(graph.nodes).toContainEqual({ id: 'logic/source-only', version: '1.2.0' });
      expect(graph.edges).toContainEqual({
        from: 'blocks/root',
        to: 'logic/source-only',
        versionConstraint: '^1.0.0',
      });
    });

    it('uses the root version and each nested dependency range independently', async () => {
      const root = createAssetManifest({
        id: 'blocks/root',
        category: 'blocks',
        version: '2.4.0',
        dependencies: { registry: [{ id: 'logic/utils', version: '^1.3.0' }] },
        installation: { modes: [{ mode: 'source' }] },
      });
      const dependency = createAssetManifest({
        id: 'logic/utils',
        category: 'logic',
        version: '1.7.0',
        installation: { modes: [{ mode: 'source' }] },
      });
      const loaded: Array<{ id: string; version?: string }> = [];
      const resolver = new DependencyResolver(
        async (id, version) => {
          loaded.push({ id, version });
          if (id === 'blocks/root' && version === '2.4.0') return root;
          if (id === 'logic/utils' && version === '1.7.0') return dependency;
          return undefined;
        },
        {
          rootVersion: '2.4.0',
          listVersions: async (id) => (id === 'logic/utils' ? ['2.0.0', '1.7.0', '1.3.0'] : []),
        },
      );

      const graph = await resolver.resolveAssetGraph('blocks/root', '2.4.0');

      expect(loaded).toEqual([
        { id: 'blocks/root', version: '2.4.0' },
        { id: 'logic/utils', version: '1.7.0' },
      ]);
      expect(graph.nodes).toEqual([
        { id: 'blocks/root', version: '2.4.0' },
        { id: 'logic/utils', version: '1.7.0' },
      ]);
      expect(graph.edges).toContainEqual({
        from: 'blocks/root',
        to: 'logic/utils',
        versionConstraint: '^1.3.0',
      });
    });
  });

  describe('detectCycles', () => {
    it('returns true for a circular dependency A -> B -> A', () => {
      const graph: DependencyGraph = {
        nodes: [
          { id: 'ui/button', version: '1.0.0' },
          { id: 'blocks/card', version: '1.0.0' },
        ],
        edges: [
          {
            from: 'ui/button',
            to: 'blocks/card',
            versionConstraint: '^1.0.0',
          },
          {
            from: 'blocks/card',
            to: 'ui/button',
            versionConstraint: '^1.0.0',
          },
        ],
      };
      const resolver = new DependencyResolver(async () => undefined);

      expect(resolver.detectCycles(graph)).toBe(true);
    });

    it('returns false for an acyclic graph', () => {
      const graph: DependencyGraph = {
        nodes: [
          { id: 'logic/utils', version: '1.0.0' },
          { id: 'blocks/card', version: '1.0.0' },
          { id: 'ui/button', version: '1.0.0' },
        ],
        edges: [
          { from: 'ui/button', to: 'blocks/card', versionConstraint: '^1.0.0' },
          { from: 'blocks/card', to: 'logic/utils', versionConstraint: '^1.0.0' },
        ],
      };
      const resolver = new DependencyResolver(async () => undefined);

      expect(resolver.detectCycles(graph)).toBe(false);
    });
  });

  describe('detectConflicts', () => {
    it('detects incompatible version constraints for the same dependency', () => {
      const graph: DependencyGraph = {
        nodes: [{ id: 'logic/utils', version: '1.0.0' }],
        edges: [
          {
            from: 'ui/button',
            to: 'logic/utils',
            versionConstraint: '^1.0.0',
          },
          {
            from: 'blocks/card',
            to: 'logic/utils',
            versionConstraint: '^2.0.0',
          },
        ],
      };
      const resolver = new DependencyResolver(async () => undefined);

      const conflicts = resolver.detectConflicts(graph);

      expect(conflicts.some((conflict) => conflict.type === 'version')).toBe(true);
      expect(
        conflicts.some(
          (conflict) =>
            conflict.type === 'version' && conflict.details.dependencyId === 'logic/utils',
        ),
      ).toBe(true);
    });

    it('detects a resolved version that violates a constraint', () => {
      const graph: DependencyGraph = {
        nodes: [{ id: 'logic/utils', version: '1.0.0' }],
        edges: [
          {
            from: 'ui/button',
            to: 'logic/utils',
            versionConstraint: '^2.0.0',
          },
        ],
      };
      const resolver = new DependencyResolver(async () => undefined);

      const conflicts = resolver.detectConflicts(graph);

      expect(conflicts.some((conflict) => conflict.type === 'version')).toBe(true);
    });

    it('returns no conflicts for compatible constraints', () => {
      const graph: DependencyGraph = {
        nodes: [{ id: 'logic/utils', version: '1.5.0' }],
        edges: [
          {
            from: 'ui/button',
            to: 'logic/utils',
            versionConstraint: '^1.0.0',
          },
          {
            from: 'blocks/card',
            to: 'logic/utils',
            versionConstraint: '^1.5.0',
          },
        ],
      };
      const resolver = new DependencyResolver(async () => undefined);

      const conflicts = resolver.detectConflicts(graph);

      expect(conflicts).toEqual([]);
    });
  });

  describe('Conflict type', () => {
    it('has a message and structured details', () => {
      const conflict: Conflict = {
        type: 'version',
        message: 'Incompatible versions for "logic/utils".',
        details: { dependencyId: 'logic/utils', left: '^1.0.0', right: '^2.0.0' },
      };

      expect(conflict.type).toBe('version');
      expect(conflict.message).toBe('Incompatible versions for "logic/utils".');
      expect(conflict.details.dependencyId).toBe('logic/utils');
    });
  });
});
