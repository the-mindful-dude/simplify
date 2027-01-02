import { describe, expect, it, vi } from 'vitest';

import { GitHubRepositorySourceProvider } from '../src/repository-source.js';
import type { GitHubAppClient } from '../src/ports.js';

const repository = {
  repositoryId: 'repo_42',
  owner: 'acme',
  name: 'assets',
  fullName: 'acme/assets',
  url: 'https://github.com/acme/assets',
  defaultBranch: 'main',
  visibility: 'private' as const,
};

function createProvider(overrides: Partial<GitHubAppClient> = {}) {
  const appClient = {
    getRepository: vi.fn(async () => repository),
    getCommitSha: vi.fn(async () => 'A'.repeat(40)),
    getRepositoryFile: vi.fn(async () => 'export const asset = true;'),
    ...overrides,
  } as unknown as GitHubAppClient;

  return {
    provider: new GitHubRepositorySourceProvider({ appClient }),
    appClient,
  };
}

const context = { installationId: 7 };

describe('GitHubRepositorySourceProvider', () => {
  it('resolves refs to immutable repository revisions', async () => {
    const { provider, appClient } = createProvider();

    const revision = await provider.resolveRevision({
      context,
      repository: { repositoryId: 'repo_42', owner: 'acme', name: 'assets' },
      ref: 'release/v1.2.0',
    });

    expect(revision).toEqual({
      repository: {
        repositoryId: 'repo_42',
        owner: 'acme',
        name: 'assets',
        url: 'https://github.com/acme/assets',
      },
      requestedRef: 'release/v1.2.0',
      commitSha: 'a'.repeat(40),
    });
    expect(appClient.getCommitSha).toHaveBeenCalledWith(7, 'acme', 'assets', 'release/v1.2.0');
  });

  it('rejects a repository identity mismatch before resolving the ref', async () => {
    const { provider, appClient } = createProvider({
      getRepository: vi.fn(async () => ({ ...repository, repositoryId: 'another-repo' })),
    });

    await expect(
      provider.resolveRevision({
        context,
        repository: { repositoryId: 'repo_42', owner: 'acme', name: 'assets' },
        ref: 'main',
      }),
    ).rejects.toMatchObject({ code: 'repository_not_found' });
    expect(appClient.getCommitSha).not.toHaveBeenCalled();
  });

  it('rejects an invalid commit returned by the source provider', async () => {
    const { provider } = createProvider({
      getCommitSha: vi.fn(async () => 'main'),
    });

    await expect(
      provider.resolveRevision({
        context,
        repository: { repositoryId: 'repo_42', owner: 'acme', name: 'assets' },
        ref: 'main',
      }),
    ).rejects.toMatchObject({ code: 'repository_ref_not_found' });
  });

  it('verifies the captured repository identity before reading a batch', async () => {
    const { provider, appClient } = createProvider();

    await expect(
      provider.verifyRepository({
        context,
        repository: {
          repositoryId: 'repo_42',
          owner: 'acme',
          name: 'assets',
          url: repository.url,
        },
      }),
    ).resolves.toBeUndefined();
    expect(appClient.getRepository).toHaveBeenCalledWith(7, 'acme', 'assets');
  });

  it('rejects a repository identity mismatch during batch verification', async () => {
    const { provider } = createProvider({
      getRepository: vi.fn(async () => ({ ...repository, repositoryId: 'transferred-repo' })),
    });

    await expect(
      provider.verifyRepository({
        context,
        repository: {
          repositoryId: 'repo_42',
          owner: 'acme',
          name: 'assets',
          url: repository.url,
        },
      }),
    ).rejects.toMatchObject({ code: 'repository_not_found' });
  });

  it('reads an explicit file from the captured immutable commit', async () => {
    const { provider, appClient } = createProvider();

    const content = await provider.readFile({
      context,
      repository: {
        repositoryId: 'repo_42',
        owner: 'acme',
        name: 'assets',
        url: repository.url,
      },
      commitSha: 'b'.repeat(40),
      path: 'assets/button/src/index.ts',
    });

    expect(content).toBe('export const asset = true;');
    expect(appClient.getRepository).not.toHaveBeenCalled();
    expect(appClient.getRepositoryFile).toHaveBeenCalledWith(
      7,
      'acme',
      'assets',
      'assets/button/src/index.ts',
      'b'.repeat(40),
    );
  });

  it('rejects unsafe paths before contacting the repository', async () => {
    const { provider, appClient } = createProvider();

    await expect(
      provider.readFile({
        context,
        repository: {
          repositoryId: 'repo_42',
          owner: 'acme',
          name: 'assets',
          url: repository.url,
        },
        commitSha: 'b'.repeat(40),
        path: '../secrets.env',
      }),
    ).rejects.toMatchObject({ code: 'manifest_path_invalid' });
    expect(appClient.getRepository).not.toHaveBeenCalled();
    expect(appClient.getRepositoryFile).not.toHaveBeenCalled();
  });

  it('revalidates repository identity before reading a captured source', async () => {
    const { provider, appClient } = createProvider({
      getRepository: vi.fn(async () => ({ ...repository, repositoryId: 'transferred-repo' })),
    });

    await expect(
      provider.readFile({
        context,
        repository: {
          repositoryId: 'repo_42',
          owner: 'acme',
          name: 'assets',
          url: repository.url,
        },
        commitSha: 'b'.repeat(40),
        path: 'assets/button/src/index.ts',
      }),
    ).rejects.toMatchObject({ code: 'repository_not_found' });
    expect(appClient.getRepositoryFile).not.toHaveBeenCalled();
  });
});
