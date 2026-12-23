import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

import {
  GitHubPublicationSourceService,
  type PublicationSourceSnapshot,
} from '../src/publication-source.js';
import type { GitHubAppClient } from '../src/ports.js';
import type { GitHubAccountConnectionService } from '../src/account-connections.js';

const snapshot: PublicationSourceSnapshot = {
  organizationId: 'org_1',
  accountConnectionId: 'connection_1',
  githubAccountId: '100',
  accountType: 'Organization',
  accountLogin: 'acme',
  repositoryId: 'repo_1',
  owner: 'acme',
  name: 'assets',
  url: 'https://github.com/acme/assets',
  requestedRef: 'v1.0.0',
  commitSha: 'a'.repeat(40),
  manifestPaths: ['assets/button/asset.json'],
  actorId: 'user_1',
  capturedAt: '2026-12-23T00:00:00.000Z',
};

function createService(manifest: string, fileContent = 'export const button = true;') {
  const getRepositoryFile = vi.fn(async (_id: number, _owner: string, _name: string, path: string, sha: string) => {
    expect(sha).toBe(snapshot.commitSha);
    if (path === 'assets/button/asset.json') return manifest;
    if (path.startsWith('assets/button/src/')) return fileContent;
    if (path === 'assets/button/README.md') return '# Button';
    throw new Error(`Unexpected repository path: ${path}`);
  });
  const appClient = {
    getRepository: vi.fn(async () => ({
      repositoryId: 'repo_1',
      owner: 'acme',
      name: 'assets',
      fullName: 'acme/assets',
      url: 'https://github.com/acme/assets',
      defaultBranch: 'main',
      visibility: 'private',
    })),
    getRepositoryFile,
  } as unknown as GitHubAppClient;
  const connections = {
    requireActiveConnection: vi.fn(async () => ({
      id: 'connection_1',
      organizationId: 'org_1',
      githubAccountId: '100',
      accountType: 'Organization' as const,
      accountLogin: 'acme',
      installationId: 42,
      status: 'active' as const,
      connectedAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    })),
  } as unknown as GitHubAccountConnectionService;
  return { service: new GitHubPublicationSourceService({ appClient, connections }), getRepositoryFile };
}

describe('GitHub publication source bundles', () => {
  const validManifest = JSON.stringify({
    schemaVersion: 1,
    id: 'ui/button',
    category: 'ui',
    name: 'Button',
    description: 'A reusable button.',
    version: '1.0.0',
    publisher: 'acme',
    status: 'community',
    license: 'MIT',
    targets: [{ language: 'typescript', framework: 'react' }],
    implementations: [
      { id: 'react', target: { language: 'typescript', framework: 'react' }, mode: 'source', entry: 'src/index.ts' },
    ],
    documentation: { readme: 'README.md' },
  });

  it('resolves only explicitly declared files under the manifest directory and records integrity', async () => {
    const { service, getRepositoryFile } = createService(validManifest);
    const bundles = await service.readAssetBundles(snapshot);

    expect(getRepositoryFile).toHaveBeenCalledTimes(3);
    expect(getRepositoryFile).toHaveBeenCalledWith(42, 'acme', 'assets', 'assets/button/src/index.ts', snapshot.commitSha);
    expect(getRepositoryFile).toHaveBeenCalledWith(42, 'acme', 'assets', 'assets/button/README.md', snapshot.commitSha);
    expect(bundles[0]?.files).toHaveLength(2);
    const source = bundles[0]?.files.find((file) => file.path.endsWith('src/index.ts'));
    expect(source?.integrity).toBe(
      `sha256-${createHash('sha256').update('export const button = true;').digest('base64')}`,
    );
    expect(source?.size).toBe(Buffer.byteLength('export const button = true;'));
  });

  it('rejects traversal paths before reading any declared source file', async () => {
    const invalidPathManifest = JSON.stringify({
      schemaVersion: 1,
      id: 'ui/button',
      category: 'ui',
      name: 'Button',
      description: 'A reusable button.',
      version: '1.0.0',
      publisher: 'acme',
      status: 'community',
      license: 'MIT',
      targets: [{ language: 'typescript', framework: 'react' }],
      implementations: [
        { id: 'react', target: { language: 'typescript', framework: 'react' }, mode: 'source', entry: '../secrets.txt' },
      ],
    });
    const { service, getRepositoryFile } = createService(invalidPathManifest);
    await expect(service.readAssetBundles(snapshot)).rejects.toMatchObject({
      code: 'manifest_path_invalid',
    });
    expect(getRepositoryFile).toHaveBeenCalledTimes(1);
  });

  it('rejects duplicate source declarations instead of producing ambiguous bundles', async () => {
    const duplicateManifest = JSON.stringify({
      schemaVersion: 1,
      id: 'ui/button',
      category: 'ui',
      name: 'Button',
      description: 'A reusable button.',
      version: '1.0.0',
      publisher: 'acme',
      status: 'community',
      license: 'MIT',
      targets: [{ language: 'typescript', framework: 'react' }],
      implementations: [
        { id: 'react', target: { language: 'typescript', framework: 'react' }, mode: 'source', entry: 'src/index.ts' },
        { id: 'react-native', target: { language: 'typescript', framework: 'react' }, mode: 'source', entry: 'src/index.ts' },
      ],
    });
    const { service } = createService(duplicateManifest);
    await expect(service.readAssetBundles(snapshot)).rejects.toMatchObject({
      code: 'manifest_path_invalid',
    });
  });

  it('rejects malformed manifest JSON', async () => {
    const { service } = createService('{not-json');
    await expect(service.readAssetBundles(snapshot)).rejects.toMatchObject({
      code: 'repository_file_invalid',
    });
  });

  it('rejects manifests that do not satisfy the canonical asset schema', async () => {
    const { service, getRepositoryFile } = createService(JSON.stringify({
      schemaVersion: 1,
      id: 'ui/button',
      implementations: [{ id: 'react', target: { language: 'typescript' }, mode: 'source', entry: 'src/index.ts' }],
    }));
    await expect(service.readAssetBundles(snapshot)).rejects.toMatchObject({
      code: 'repository_file_invalid',
    });
    expect(getRepositoryFile).toHaveBeenCalledTimes(1);
  });

  it('rejects a publication whose combined source files exceed the aggregate size limit', async () => {
    const implementations = Array.from({ length: 6 }, (_, index) => ({
      id: `implementation-${index}`,
      target: { language: 'typescript', framework: 'react' },
      mode: 'source',
      entry: `src/file-${index}.ts`,
    }));
    const manifest = JSON.stringify({
      schemaVersion: 1,
      id: 'ui/button',
      category: 'ui',
      name: 'Button',
      description: 'A reusable button.',
      version: '1.0.0',
      publisher: 'acme',
      status: 'community',
      license: 'MIT',
      targets: [{ language: 'typescript', framework: 'react' }],
      implementations,
    });
    const { service } = createService(manifest, 'x'.repeat(1_800_000));
    await expect(service.readAssetBundles(snapshot)).rejects.toMatchObject({
      code: 'payload_too_large',
    });
  });

  it('rejects oversized declared files', async () => {
    const { service } = createService(validManifest, 'x'.repeat(2_000_001));
    await expect(service.readAssetBundles(snapshot)).rejects.toMatchObject({
      code: 'payload_too_large',
    });
  });
});
