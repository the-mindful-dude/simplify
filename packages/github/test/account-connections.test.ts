import { describe, expect, it } from 'vitest';
import {
  GitHubAccountConnectionService,
  GitHubIntegrationError,
  GitHubPublicationSourceService,
  InMemoryGitHubAccountConnectionStore,
} from '../src/index.js';
import type { GitHubAppClient, GitHubInstallation, GitHubRepositorySummary } from '../src/ports.js';

const sha = 'a'.repeat(40);

class FakeClient implements GitHubAppClient {
  installation: GitHubInstallation = {
    installationId: 77,
    accountId: '9001',
    accountType: 'Organization',
    account: 'acme',
    suspended: false,
  };
  repository: GitHubRepositorySummary = {
    repositoryId: '12345',
    owner: 'acme',
    name: 'design-system',
    fullName: 'acme/design-system',
    url: 'https://github.com/acme/design-system',
    defaultBranch: 'main',
    visibility: 'private',
  };
  readonly readPaths: string[] = [];
  async createInstallationToken() {
    return { token: 'secret', expiresAt: '2030-01-01T00:00:00.000Z' };
  }
  async getInstallation() {
    return this.installation;
  }
  async listInstallationRepositories() {
    return [this.repository];
  }
  async getRepository() {
    return this.repository;
  }
  async getLatestCommitSha() {
    return sha;
  }
  async getCommitSha() {
    return sha;
  }
  async getRepositoryFile(_i: number, _o: string, _n: string, path: string, commitSha: string) {
    this.readPaths.push(path);
    expect(commitSha).toBe(sha);
    return JSON.stringify({ path });
  }
  async getAuthenticatedUser() {
    return { id: 1, login: 'acme' };
  }
}

function setup(client = new FakeClient()) {
  const connections = new GitHubAccountConnectionService({
    appClient: client,
    store: new InMemoryGitHubAccountConnectionStore(),
    now: () => new Date('2026-12-21T12:00:00.000Z'),
    createId: () => 'connection-1',
  });
  const publications = new GitHubPublicationSourceService({
    appClient: client,
    connections,
    now: () => new Date('2026-12-21T12:01:00.000Z'),
  });
  return { client, connections, publications };
}

const input = {
  organizationId: 'org_123',
  installationId: 77,
  expectedAccountId: '9001',
  expectedAccountType: 'Organization' as const,
};

describe('organization GitHub account connection lifecycle', () => {
  it('connects the account and discovers repositories through its installation', async () => {
    const { connections, client } = setup();
    const connection = await connections.connect(input);
    expect(connection).toMatchObject({
      organizationId: 'org_123',
      githubAccountId: '9001',
      accountType: 'Organization',
      installationId: 77,
      status: 'active',
    });
    expect(await connections.listRepositories('org_123')).toEqual([client.repository]);
  });

  it('connects directly from a callback installation ID using the account identity fetched from GitHub', async () => {
    const { connections, client } = setup();
    const connection = await connections.connectInstallation('org_123', 77);
    expect(connection).toMatchObject({
      organizationId: 'org_123',
      githubAccountId: client.installation.accountId,
      accountType: client.installation.accountType,
      accountLogin: client.installation.account,
      installationId: client.installation.installationId,
      status: 'active',
    });
  });

  it('rejects a callback whose installation account identity differs', async () => {
    const { connections } = setup();
    await expect(
      connections.connect({ ...input, expectedAccountId: 'wrong' }),
    ).rejects.toMatchObject({ code: 'account_mismatch' });
  });

  it('rejects suspended installations', async () => {
    const client = new FakeClient();
    client.installation = { ...client.installation, suspended: true };
    const { connections } = setup(client);
    await expect(connections.connect(input)).rejects.toMatchObject({
      code: 'installation_suspended',
    });
  });

  it('supports a GitHub user account as the organization integration', async () => {
    const client = new FakeClient();
    client.installation = {
      ...client.installation,
      accountId: '9002',
      accountType: 'User',
      account: 'maintainer',
    };
    const { connections } = setup(client);
    await expect(
      connections.connect({ ...input, expectedAccountId: '9002', expectedAccountType: 'User' }),
    ).resolves.toMatchObject({ accountType: 'User', accountLogin: 'maintainer' });
  });

  it('does not mark a connection revoked when installation inspection fails transiently', async () => {
    const client = new FakeClient();
    const { connections } = setup(client);
    await connections.connect(input);
    client.getInstallation = async () => {
      throw new GitHubIntegrationError('auth_failed', 'GitHub API temporarily unavailable');
    };

    await expect(connections.inspect('org_123')).rejects.toMatchObject({ code: 'auth_failed' });
  });

  it('applies signed installation deletion and suspension lifecycle events', async () => {
    const { connections, client } = setup();
    await connections.connect(input);
    client.installation = { ...client.installation, suspended: true };
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation',
        action: 'suspend',
        installationId: 77,
        accountId: '9001',
        accountType: 'Organization',
        repositoryIds: [],
      }),
    ).resolves.toMatchObject([{ status: 'suspended' }]);
    await expect(connections.requireActiveConnection('org_123')).rejects.toMatchObject({
      code: 'account_connection_inactive',
    });
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation',
        action: 'deleted',
        installationId: 77,
        accountId: '9001',
        accountType: 'Organization',
        repositoryIds: [],
      }),
    ).resolves.toMatchObject([{ status: 'revoked' }]);
  });

  it('revalidates an installation before restoring a suspended connection', async () => {
    const client = new FakeClient();
    const { connections } = setup(client);
    await connections.connect(input);
    await connections.applyInstallationLifecycleEvent({
      event: 'installation',
      action: 'suspend',
      installationId: 77,
      accountId: '9001',
      accountType: 'Organization',
      repositoryIds: [],
    });
    client.installation = { ...client.installation, suspended: false };
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation',
        action: 'unsuspend',
        installationId: 77,
        accountId: '9001',
        accountType: 'Organization',
        repositoryIds: [],
      }),
    ).resolves.toMatchObject([{ status: 'active' }]);
  });

  it('does not reconnect disconnected organizations or react to repository-scope events', async () => {
    const { connections } = setup();
    await connections.connect(input);
    await connections.disconnect('org_123');
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation',
        action: 'unsuspend',
        installationId: 77,
        accountId: '9001',
        accountType: 'Organization',
        repositoryIds: [],
      }),
    ).resolves.toMatchObject([{ status: 'disconnected' }]);
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation_repositories',
        action: 'removed',
        installationId: 77,
        repositoryIds: ['12345'],
      }),
    ).resolves.toEqual([]);
  });

  it('updates every organization sharing the same GitHub App installation', async () => {
    const { connections } = setup();
    await connections.connect(input);
    await connections.connect({ ...input, organizationId: 'org_456' });
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation',
        action: 'deleted',
        installationId: 77,
        accountId: '9001',
        accountType: 'Organization',
        repositoryIds: [],
      }),
    ).resolves.toMatchObject([
      { organizationId: 'org_123', status: 'revoked' },
      { organizationId: 'org_456', status: 'revoked' },
    ]);
  });

  it('rejects installation webhook account identity mismatches', async () => {
    const { connections } = setup();
    await connections.connect(input);
    await expect(
      connections.applyInstallationLifecycleEvent({
        event: 'installation',
        action: 'deleted',
        installationId: 77,
        accountId: 'other-account',
        accountType: 'Organization',
        repositoryIds: [],
      }),
    ).rejects.toMatchObject({ code: 'account_mismatch' });
    await expect(connections.inspect('org_123')).resolves.toMatchObject({ status: 'active' });
  });

  it('marks a missing installation revoked and blocks repository discovery', async () => {
    const client = new FakeClient();
    const { connections } = setup(client);
    await connections.connect(input);
    client.getInstallation = async () => {
      throw new GitHubIntegrationError('installation_not_found', 'revoked');
    };
    await expect(connections.listRepositories('org_123')).rejects.toMatchObject({
      code: 'account_connection_inactive',
    });
    await expect(connections.inspect('org_123')).resolves.toMatchObject({ status: 'revoked' });
  });

  it('disconnects without deleting the organization connection record', async () => {
    const { connections } = setup();
    const connected = await connections.connect(input);
    const disconnected = await connections.disconnect('org_123');
    expect(disconnected).toMatchObject({ id: connected.id, status: 'disconnected' });
    await expect(connections.listRepositories('org_123')).rejects.toMatchObject({
      code: 'account_connection_inactive',
    });
  });

  it('reconnects the same account while preserving its connection identity', async () => {
    const { connections } = setup();
    const connected = await connections.connect(input);
    await connections.disconnect('org_123');
    const reconnected = await connections.reconnect(input);
    expect(reconnected.id).toBe(connected.id);
    expect(reconnected.status).toBe('active');
  });
});

describe('publication-scoped repository source', () => {
  it('resolves a ref to an immutable SHA and reads only explicitly declared manifests', async () => {
    const { connections, publications, client } = setup();
    const connection = await connections.connect(input);
    const snapshot = await publications.resolve({
      organizationId: 'org_123',
      accountConnectionId: connection.id,
      repositoryId: '12345',
      owner: 'acme',
      name: 'design-system',
      ref: 'refs/tags/v1.2.0',
      manifestPaths: ['simplify/library.json', 'simplify/assets/button.json'],
      actorId: 'user_456',
    });
    expect(snapshot).toMatchObject({
      organizationId: 'org_123',
      repositoryId: '12345',
      requestedRef: 'refs/tags/v1.2.0',
      commitSha: sha,
      actorId: 'user_456',
    });
    await publications.readManifests(snapshot);
    expect(client.readPaths).toEqual(['simplify/library.json', 'simplify/assets/button.json']);
  });

  it('rejects repository identity changes even when owner and name still resolve', async () => {
    const { connections, publications, client } = setup();
    const connection = await connections.connect(input);
    client.getRepository = async () => ({ ...client.repository, repositoryId: 'other-id' });
    await expect(
      publications.resolve({
        organizationId: 'org_123',
        accountConnectionId: connection.id,
        repositoryId: '12345',
        owner: 'acme',
        name: 'design-system',
        ref: 'main',
        manifestPaths: ['simplify/library.json'],
        actorId: 'user_456',
      }),
    ).rejects.toMatchObject({ code: 'repository_not_found' });
  });

  it('rejects traversal, duplicate and glob manifest paths', async () => {
    const { connections, publications } = setup();
    const connection = await connections.connect(input);
    const base = {
      organizationId: 'org_123',
      accountConnectionId: connection.id,
      repositoryId: '12345',
      owner: 'acme',
      name: 'design-system',
      ref: 'main',
      actorId: 'user_456',
    };
    for (const manifestPaths of [
      ['../secret.json'],
      ['/root.json'],
      ['folder//asset.json'],
      ['simplify/library.json', 'simplify/library.json'],
      ['**/*.json'],
    ]) {
      await expect(publications.resolve({ ...base, manifestPaths })).rejects.toBeInstanceOf(
        GitHubIntegrationError,
      );
    }
  });

  it('blocks reads after the account connection is disconnected', async () => {
    const { connections, publications } = setup();
    const connection = await connections.connect(input);
    const snapshot = await publications.resolve({
      organizationId: 'org_123',
      accountConnectionId: connection.id,
      repositoryId: '12345',
      owner: 'acme',
      name: 'design-system',
      ref: 'main',
      manifestPaths: ['simplify/library.json'],
      actorId: 'user_456',
    });
    await connections.disconnect('org_123');
    await expect(publications.readManifests(snapshot)).rejects.toMatchObject({
      code: 'account_connection_inactive',
    });
  });
});
