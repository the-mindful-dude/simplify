import {
  createServer,
  request as httpRequest,
  type IncomingHttpHeaders,
  type Server,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { computeWebhookSignature } from '@simplify-dev/github';
import type { MembershipActor, OrganizationPermission } from '@simplify-dev/organizations';
import type {
  GitHubAccountConnection,
  GitHubRepositorySummary,
  InstallationLifecycleEvent,
  RepositoryLifecycleEvent,
  WebhookEventPort,
} from '@simplify-dev/github';
import { createRequestHandler, MAX_PAYLOAD_BYTES } from '../src/app.js';
import type { CreateRequestHandlerOptions } from '../src/app.js';
import { createGitHubWebhookEventHandlers } from '../src/server.js';
import { buildSignedWebhookRequest, webhookFixture } from '../src/dev/local-signed-request.js';

const secret = 'local-webhook-secret';

class RecordingEventPort implements WebhookEventPort {
  readonly repositoryEvents: RepositoryLifecycleEvent[] = [];
  readonly installationEvents: InstallationLifecycleEvent[] = [];

  async onRepositoryLifecycle(event: RepositoryLifecycleEvent): Promise<void> {
    this.repositoryEvents.push(event);
  }

  async onInstallationLifecycle(event: InstallationLifecycleEvent): Promise<void> {
    this.installationEvents.push(event);
  }
}

const openServers: Server[] = [];

async function startTestServer(
  options: Pick<
    CreateRequestHandlerOptions,
    | 'env'
    | 'eventHandlers'
    | 'sessionVerifier'
    | 'membershipService'
    | 'githubAccountService'
    | 'installationStateService'
    | 'publicationWorkflow'
    | 'publicationStore'
  > = {},
): Promise<number> {
  const requestHandler = createRequestHandler({
    env: options.env ?? { GITHUB_APP_WEBHOOK_SECRET: secret },
    ...(options.eventHandlers ? { eventHandlers: options.eventHandlers } : {}),
    ...(options.sessionVerifier ? { sessionVerifier: options.sessionVerifier } : {}),
    ...(options.membershipService ? { membershipService: options.membershipService } : {}),
    ...(options.githubAccountService ? { githubAccountService: options.githubAccountService } : {}),
    ...(options.installationStateService
      ? { installationStateService: options.installationStateService }
      : {}),
    ...(options.publicationWorkflow ? { publicationWorkflow: options.publicationWorkflow } : {}),
    ...(options.publicationStore ? { publicationStore: options.publicationStore } : {}),
  });
  const server = createServer((request, response) => {
    void requestHandler(request, response);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  openServers.push(server);
  return (server.address() as AddressInfo).port;
}

interface SendOptions {
  readonly method: string;
  readonly path: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: string;
}

interface TestResponse {
  readonly status: number;
  readonly headers: IncomingHttpHeaders;
  readonly body: string;
}

function send(port: number, options: SendOptions): Promise<TestResponse> {
  return new Promise((resolve, reject) => {
    const clientRequest = httpRequest(
      {
        host: '127.0.0.1',
        port,
        method: options.method,
        path: options.path,
        headers: options.headers,
      },
      (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () =>
          resolve({
            status: response.statusCode ?? 0,
            headers: response.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        );
        response.on('error', reject);
      },
    );
    clientRequest.on('error', reject);
    if (options.body !== undefined) {
      clientRequest.write(options.body);
    }
    clientRequest.end();
  });
}

function postWebhook(port: number, deliveryId: string, event: string, payload: unknown) {
  const signed = buildSignedWebhookRequest({ secret, event, payload, deliveryId });
  return send(port, {
    method: 'POST',
    path: '/webhooks/github',
    headers: signed.headers,
    body: signed.body,
  });
}

afterEach(async () => {
  while (openServers.length > 0) {
    const server = openServers.pop();
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  }
});

describe('registry-api HTTP boundary', () => {
  it('requires a database before enabling production lifecycle processing', () => {
    expect(() => createGitHubWebhookEventHandlers({ NODE_ENV: 'production' })).toThrow(
      'DATABASE_URL is required',
    );
  });

  it('requires complete GitHub App credentials in production', () => {
    expect(() =>
      createGitHubWebhookEventHandlers({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgres://simplify:simplify@localhost:5432/simplify',
      }),
    ).toThrow('GitHub App configuration is required in production');
  });

  it('requires the GitHub App slug in production before enabling the installation workflow', () => {
    expect(() =>
      createGitHubWebhookEventHandlers({
        NODE_ENV: 'production',
        DATABASE_URL: 'postgres://simplify:simplify@localhost:5432/simplify',
        GITHUB_APP_ID: '123',
        GITHUB_APP_PRIVATE_KEY: 'test-private-key',
        GITHUB_APP_CLIENT_ID: 'client-id',
        GITHUB_APP_CLIENT_SECRET: 'client-secret',
        GITHUB_APP_WEBHOOK_SECRET: 'webhook-secret',
      }),
    ).toThrow('GITHUB_APP_SLUG');
  });

  it('keeps local webhook development available without production integrations', () => {
    expect(createGitHubWebhookEventHandlers({ NODE_ENV: 'development' })).toBeUndefined();
  });

  it('accepts a signed delivery with only the webhook secret configured', async () => {
    const port = await startTestServer({
      env: {
        GITHUB_APP_WEBHOOK_SECRET: secret,
        GITHUB_APP_ID: '',
        GITHUB_APP_PRIVATE_KEY: '',
        GITHUB_APP_CLIENT_ID: '',
        GITHUB_APP_CLIENT_SECRET: '',
      },
    });

    const response = await postWebhook(port, 'http-accept-1', 'push', webhookFixture('push'));

    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toMatchObject({
      accepted: true,
      deliveryId: 'http-accept-1',
      event: 'push',
      status: 'processed',
    });
    expect(response.body).not.toContain(secret);
  });

  it('rejects a bad signature with 401 and a generic error body', async () => {
    const port = await startTestServer();
    const signed = buildSignedWebhookRequest({
      secret,
      event: 'push',
      payload: webhookFixture('push'),
      deliveryId: 'http-401-1',
    });

    const response = await send(port, {
      method: 'POST',
      path: '/webhooks/github',
      headers: { ...signed.headers, 'x-hub-signature-256': 'sha256=deadbeef' },
      body: signed.body,
    });

    expect(response.status).toBe(401);
    expect(JSON.parse(response.body)).toEqual({ error: 'invalid_signature' });
  });

  it('rejects invalid JSON with 400', async () => {
    const port = await startTestServer();
    const body = 'not-json';

    const response = await send(port, {
      method: 'POST',
      path: '/webhooks/github',
      headers: {
        'content-type': 'application/json',
        'x-github-event': 'push',
        'x-github-delivery': 'http-400-json-1',
        'x-hub-signature-256': computeWebhookSignature(secret, body),
      },
      body,
    });

    expect(response.status).toBe(400);
    expect(JSON.parse(response.body)).toEqual({ error: 'invalid_payload' });
  });

  it('responds 400 before tearing down an oversized request', async () => {
    const port = await startTestServer();
    const body = 'x'.repeat(MAX_PAYLOAD_BYTES + 1);

    const response = await send(port, {
      method: 'POST',
      path: '/webhooks/github',
      headers: {
        'content-type': 'application/json',
        'x-github-event': 'push',
        'x-github-delivery': 'http-400-large-1',
        'x-hub-signature-256': computeWebhookSignature(secret, body),
      },
      body,
    });

    expect(response.status).toBe(400);
    expect(JSON.parse(response.body)).toEqual({ error: 'invalid_payload' });
  });

  it('returns 500 when the webhook secret is not configured', async () => {
    const port = await startTestServer({ env: { PORT: '3002' } });

    const response = await postWebhook(port, 'http-500-1', 'push', webhookFixture('push'));

    expect(response.status).toBe(500);
    expect(JSON.parse(response.body)).toEqual({ error: 'github_app_not_configured' });
  });

  it('reports a repeated delivery as duplicate', async () => {
    const port = await startTestServer();
    const payload = webhookFixture('push');

    const first = await postWebhook(port, 'http-duplicate-1', 'push', payload);
    const second = await postWebhook(port, 'http-duplicate-1', 'push', payload);

    expect(first.status).toBe(200);
    expect(JSON.parse(first.body)).toMatchObject({ status: 'processed' });
    expect(second.status).toBe(200);
    expect(JSON.parse(second.body)).toMatchObject({ status: 'duplicate' });
  });

  it('dispatches each supported event to the injected port', async () => {
    const eventHandlers = new RecordingEventPort();
    const port = await startTestServer({ eventHandlers });
    const events = [
      'push',
      'create',
      'release',
      'repository',
      'installation',
      'installation_repositories',
    ] as const;

    const responses = [];
    for (const event of events) {
      responses.push(await postWebhook(port, `http-event-${event}`, event, webhookFixture(event)));
    }

    responses.forEach((response) => {
      expect(response.status).toBe(200);
      expect(JSON.parse(response.body)).toMatchObject({ accepted: true, status: 'processed' });
    });

    const bodies = responses.map(
      (response) => JSON.parse(response.body) as Record<string, unknown>,
    );
    expect(bodies[0]).not.toHaveProperty('stableReleaseCandidate');
    expect(bodies[1]).toMatchObject({ stableReleaseCandidate: true, action: 'tag_created' });
    expect(bodies[2]).toMatchObject({ stableReleaseCandidate: true, action: 'release_published' });
    expect(bodies[3]).toMatchObject({ action: 'created' });
    expect(bodies[4]).toMatchObject({ action: 'created' });
    expect(bodies[5]).toMatchObject({ action: 'added' });

    expect(eventHandlers.repositoryEvents).toHaveLength(1);
    expect(eventHandlers.installationEvents).toHaveLength(2);
  });

  it('returns session-derived organization permissions without trusting caller-supplied user IDs', async () => {
    const authorizeMany = vi.fn(
      async (actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'organization.read' || permission === 'assets.publish',
          permission,
          reason:
            permission === 'organization.read' || permission === 'assets.publish'
              ? ('allowed' as const)
              : ('permission_denied' as const),
          membership: {
            id: 'membership_1',
            organizationId: actor.organizationId,
            userId: actor.userId,
            role: 'publisher' as const,
            status: 'active' as const,
            createdAt: '2026-12-22T00:00:00.000Z',
            updatedAt: '2026-12-22T00:00:00.000Z',
          },
        })),
    );
    const sessionVerifier = vi.fn(async (token: string) => {
      if (token !== 'valid-session-token') throw new Error('invalid session');
      return { userId: 'authenticated-user' };
    });
    const port = await startTestServer({
      sessionVerifier,
      membershipService: { authorizeMany },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/access',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(200);
    expect(sessionVerifier).toHaveBeenCalledWith('valid-session-token');
    expect(authorizeMany).toHaveBeenCalledTimes(1);
    expect(authorizeMany.mock.calls[0]?.[0].userId).toBe('authenticated-user');
    expect(JSON.parse(response.body)).toMatchObject({
      organizationId: 'org_1',
      membership: { role: 'publisher', status: 'active' },
      permissions: {
        'organization.read': true,
        'assets.publish': true,
        'organization.settings.manage': false,
      },
    });
  });

  it('rejects organization access requests without a bearer token', async () => {
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'authenticated-user' })),
      membershipService: { authorizeMany: vi.fn() },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/access',
    });

    expect(response.status).toBe(401);
    expect(JSON.parse(response.body)).toEqual({ error: 'authentication_required' });
  });

  it('authorizes GitHub connection inspection and repository discovery by organization role', async () => {
    const connection: GitHubAccountConnection = {
      id: 'connection_1',
      organizationId: 'org_1',
      githubAccountId: '12345',
      accountType: 'Organization',
      accountLogin: 'simplify-labs',
      installationId: 987,
      status: 'active',
      connectedAt: '2026-12-23T10:00:00.000Z',
      updatedAt: '2026-12-23T10:00:00.000Z',
    };
    const repositories: GitHubRepositorySummary[] = [
      {
        repositoryId: 'repo_1',
        owner: 'simplify-labs',
        name: 'assets',
        fullName: 'simplify-labs/assets',
        url: 'https://github.com/simplify-labs/assets',
        defaultBranch: 'main',
        visibility: 'private',
      },
    ];
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'github.account.read',
          permission,
          reason:
            permission === 'github.account.read'
              ? ('allowed' as const)
              : ('permission_denied' as const),
        })),
    );
    const githubAccountService = {
      inspect: vi.fn(async () => connection),
      listRepositories: vi.fn(async () => repositories),
      disconnect: vi.fn(async () => ({ ...connection, status: 'disconnected' as const })),
    };
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'publisher-user' })),
      membershipService: { authorizeMany },
      githubAccountService,
    });

    const status = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/github/connection',
      headers: { authorization: 'Bearer valid-session-token' },
    });
    const discovered = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/github/repositories',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(status.status).toBe(200);
    expect(status.headers['cache-control']).toBe('private, no-store');
    expect(JSON.parse(status.body)).toMatchObject({
      connection: {
        id: 'connection_1',
        accountLogin: 'simplify-labs',
        accountType: 'Organization',
        status: 'active',
      },
    });
    expect(discovered.status).toBe(200);
    expect(JSON.parse(discovered.body).repositories).toEqual(repositories);
    expect(githubAccountService.inspect).toHaveBeenCalledWith('org_1');
    expect(githubAccountService.listRepositories).toHaveBeenCalledWith('org_1');
    expect(authorizeMany).toHaveBeenCalledTimes(2);
    expect(authorizeMany.mock.calls[0]?.[1]).toEqual(['github.account.read']);
  });

  it('denies GitHub integration reads to members without the dedicated permission', async () => {
    const githubAccountService = {
      inspect: vi.fn(),
      listRepositories: vi.fn(),
      disconnect: vi.fn(),
    };
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'member-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: false,
              permission,
              reason: 'permission_denied' as const,
            })),
        ),
      },
      githubAccountService,
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/github/repositories',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(403);
    expect(JSON.parse(response.body)).toEqual({ error: 'organization_access_denied' });
    expect(githubAccountService.listRepositories).not.toHaveBeenCalled();
  });

  it('requires the disconnect permission before revoking an organization GitHub connection', async () => {
    const connection: GitHubAccountConnection = {
      id: 'connection_1',
      organizationId: 'org_1',
      githubAccountId: '12345',
      accountType: 'User',
      accountLogin: 'publisher',
      installationId: 987,
      status: 'disconnected',
      connectedAt: '2026-12-23T10:00:00.000Z',
      updatedAt: '2026-12-23T11:00:00.000Z',
      disconnectedAt: '2026-12-23T11:00:00.000Z',
    };
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'github.account.disconnect',
          permission,
          reason:
            permission === 'github.account.disconnect'
              ? ('allowed' as const)
              : ('permission_denied' as const),
        })),
    );
    const githubAccountService = {
      inspect: vi.fn(),
      listRepositories: vi.fn(),
      disconnect: vi.fn(async () => connection),
    };
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'owner-user' })),
      membershipService: { authorizeMany },
      githubAccountService,
    });

    const response = await send(port, {
      method: 'DELETE',
      path: '/v1/organizations/org_1/github/connection',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(200);
    expect(authorizeMany.mock.calls[0]?.[1]).toEqual(['github.account.disconnect']);
    expect(githubAccountService.disconnect).toHaveBeenCalledWith('org_1');
    expect(JSON.parse(response.body)).toMatchObject({
      disconnected: true,
      connection: { status: 'disconnected' },
    });
  });

  it('starts GitHub App installation after authenticating and authorizing the organization actor', async () => {
    const create = vi.fn(async () => 'A'.repeat(43));
    const port = await startTestServer({
      env: { GITHUB_APP_SLUG: 'simplify-dev' },
      sessionVerifier: vi.fn(async () => ({ userId: 'owner-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: permission === 'github.account.connect',
              permission,
              reason: 'allowed' as const,
            })),
        ),
      },
      githubAccountService: {
        inspect: vi.fn(),
        listRepositories: vi.fn(),
        disconnect: vi.fn(),
        connectInstallation: vi.fn(),
      },
      installationStateService: { create, consume: vi.fn() },
    });
    const response = await send(port, {
      method: 'POST',
      path: '/v1/organizations/org_1/github/installation',
      headers: { authorization: 'Bearer valid-session-token' },
    });
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(JSON.parse(response.body).installationUrl).toBe(
      `https://github.com/apps/simplify-dev/installations/new?state=${'A'.repeat(43)}`,
    );
    expect(create).toHaveBeenCalledWith({ organizationId: 'org_1', userId: 'owner-user' });
  });

  it('consumes installation state, rechecks connect permission and saves the verified installation', async () => {
    const consume = vi.fn(async () => ({
      organizationId: 'org_1',
      userId: 'owner-user',
      expiresAt: '2026-12-23T12:10:00.000Z',
    }));
    const connectInstallation = vi.fn(async () => ({
      id: 'connection_2',
      organizationId: 'org_1',
      githubAccountId: '42',
      accountType: 'Organization' as const,
      accountLogin: 'simplify-dev',
      installationId: 987,
      status: 'active' as const,
      connectedAt: '2026-12-23T12:00:00.000Z',
      updatedAt: '2026-12-23T12:00:00.000Z',
    }));
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'github.account.connect',
          permission,
          reason: 'allowed' as const,
        })),
    );
    const port = await startTestServer({
      membershipService: { authorizeMany },
      githubAccountService: {
        inspect: vi.fn(),
        listRepositories: vi.fn(),
        disconnect: vi.fn(),
        connectInstallation,
      },
      installationStateService: { create: vi.fn(), consume },
    });
    const response = await send(port, {
      method: 'GET',
      path: `/github/installation/callback?installation_id=987&setup_action=install&state=${'B'.repeat(43)}`,
    });
    expect(response.status).toBe(200);
    expect(JSON.parse(response.body)).toMatchObject({
      connected: true,
      connection: { organizationId: 'org_1', accountLogin: 'simplify-dev' },
    });
    expect(authorizeMany).toHaveBeenCalledWith({ organizationId: 'org_1', userId: 'owner-user' }, [
      'github.account.connect',
    ]);
    expect(connectInstallation).toHaveBeenCalledWith('org_1', 987);
  });

  it('does not consume valid installation state for malformed callback parameters', async () => {
    const consume = vi.fn(async () => ({
      organizationId: 'org_1',
      userId: 'owner-user',
      expiresAt: '2026-12-23T12:10:00.000Z',
    }));
    const connectInstallation = vi.fn();
    const port = await startTestServer({
      membershipService: { authorizeMany: vi.fn() },
      githubAccountService: {
        inspect: vi.fn(),
        listRepositories: vi.fn(),
        disconnect: vi.fn(),
        connectInstallation,
      },
      installationStateService: { create: vi.fn(), consume },
    });

    const response = await send(port, {
      method: 'GET',
      path: `/github/installation/callback?installation_id=not-a-number&setup_action=install&state=${'D'.repeat(43)}`,
    });

    expect(response.status).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      error: 'github_installation_callback_invalid',
    });
    expect(consume).not.toHaveBeenCalled();
    expect(connectInstallation).not.toHaveBeenCalled();
  });

  it('rejects replayed or expired installation state before touching GitHub', async () => {
    const connectInstallation = vi.fn();
    const port = await startTestServer({
      membershipService: { authorizeMany: vi.fn() },
      githubAccountService: {
        inspect: vi.fn(),
        listRepositories: vi.fn(),
        disconnect: vi.fn(),
        connectInstallation,
      },
      installationStateService: { create: vi.fn(), consume: vi.fn(async () => undefined) },
    });
    const response = await send(port, {
      method: 'GET',
      path: `/github/installation/callback?installation_id=987&setup_action=install&state=${'C'.repeat(43)}`,
    });
    expect(response.status).toBe(400);
    expect(JSON.parse(response.body)).toEqual({
      error: 'github_installation_state_invalid_or_expired',
    });
    expect(connectInstallation).not.toHaveBeenCalled();
  });

  it('publishes an explicitly selected asset after session and organization authorization', async () => {
    const publication = {
      id: 'publication_1',
      organizationId: 'org_1',
      assetId: 'components/button',
      version: '1.2.0',
      publisher: 'acme',
      actorUserId: 'publisher-user',
      source: {
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        url: 'https://github.com/acme/assets',
        requestedRef: 'v1.2.0',
        commitSha: 'a'.repeat(40),
      },
      manifestPath: 'assets/button/asset.json',
      manifest: { id: 'components/button', version: '1.2.0', publisher: 'acme' },
      artifactIntegrity: 'sha256-verified',
      artifactSize: 128,
      publishedAt: '2026-12-24T12:00:00.000Z',
      files: [],
    };
    const publish = vi.fn(async () => ({ status: 'created' as const, publication }));
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'assets.publish',
          permission,
          reason:
            permission === 'assets.publish' ? ('allowed' as const) : ('permission_denied' as const),
        })),
    );
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'publisher-user' })),
      membershipService: { authorizeMany },
      publicationWorkflow: { publish },
    });

    const response = await send(port, {
      method: 'POST',
      path: '/v1/organizations/org_1/publications',
      headers: {
        authorization: 'Bearer valid-session-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        ref: 'v1.2.0',
        manifestPath: 'assets/button/asset.json',
      }),
    });

    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(authorizeMany).toHaveBeenCalledWith(
      { organizationId: 'org_1', userId: 'publisher-user' },
      ['assets.publish'],
    );
    expect(publish).toHaveBeenCalledWith({
      organizationId: 'org_1',
      actorId: 'publisher-user',
      accountConnectionId: 'connection_1',
      repositoryId: '987654',
      owner: 'acme',
      name: 'assets',
      ref: 'v1.2.0',
      manifestPath: 'assets/button/asset.json',
    });
    expect(JSON.parse(response.body)).toMatchObject({
      status: 'created',
      publication: {
        assetId: 'components/button',
        version: '1.2.0',
        source: { commitSha: 'a'.repeat(40) },
      },
    });
    expect(response.body).not.toContain('files');
  });

  it('rejects unauthorized publication and never invokes the publication workflow', async () => {
    const publish = vi.fn();
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'member-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: false,
              permission,
              reason: 'permission_denied' as const,
            })),
        ),
      },
      publicationWorkflow: { publish },
    });

    const response = await send(port, {
      method: 'POST',
      path: '/v1/organizations/org_1/publications',
      headers: { authorization: 'Bearer valid-session-token' },
      body: JSON.stringify({
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        ref: 'main',
        manifestPath: 'assets/button/asset.json',
      }),
    });

    expect(response.status).toBe(403);
    expect(JSON.parse(response.body)).toEqual({ error: 'organization_access_denied' });
    expect(publish).not.toHaveBeenCalled();
  });

  it('returns a stable conflict response when a published semantic version already contains different content', async () => {
    const existing = {
      id: 'publication_existing',
      organizationId: 'org_1',
      assetId: 'components/button',
      version: '1.2.0',
      publisher: 'acme',
      actorUserId: 'publisher-user',
      source: {
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        url: 'https://github.com/acme/assets',
        requestedRef: 'v1.2.0',
        commitSha: 'a'.repeat(40),
      },
      manifestPath: 'assets/button/asset.json',
      manifest: { id: 'components/button', version: '1.2.0', publisher: 'acme' },
      artifactIntegrity: 'sha256-existing',
      artifactSize: 128,
      publishedAt: '2026-12-24T12:00:00.000Z',
      files: [],
    };
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'publisher-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: permission === 'assets.publish',
              permission,
              reason: 'allowed' as const,
            })),
        ),
      },
      publicationWorkflow: {
        publish: vi.fn(async () => ({ status: 'version_conflict' as const, existing })),
      },
    });

    const response = await send(port, {
      method: 'POST',
      path: '/v1/organizations/org_1/publications',
      headers: { authorization: 'Bearer valid-session-token' },
      body: JSON.stringify({
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        ref: 'v1.2.0',
        manifestPath: 'assets/button/asset.json',
      }),
    });

    expect(response.status).toBe(409);
    expect(JSON.parse(response.body)).toMatchObject({
      error: 'asset_version_conflict',
      existing: {
        id: 'publication_existing',
        assetId: 'components/button',
        version: '1.2.0',
        artifactIntegrity: 'sha256-existing',
      },
    });
  });

  it('lists private publication history with an opaque keyset cursor', async () => {
    const nextCursor = {
      publishedAt: '2026-12-24T11:00:00.000Z',
      id: 'publication_older',
    };
    const listVersions = vi.fn(async () => ({
      items: [
        {
          id: 'publication_newer',
          organizationId: 'org_1',
          assetId: 'components/button',
          version: '1.2.0',
          publisher: 'acme',
          artifactIntegrity: 'sha256-new',
          artifactSize: 128,
          publishedAt: '2026-12-24T12:00:00.000Z',
          source: {
            repositoryId: '987654',
            owner: 'acme',
            name: 'assets',
            commitSha: 'a'.repeat(40),
          },
        },
      ],
      nextCursor,
    }));
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'private_assets.read',
          permission,
          reason: 'allowed' as const,
        })),
    );
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'member-user' })),
      membershipService: { authorizeMany },
      publicationStore: { getVersion: vi.fn(), listVersions },
    });

    const first = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/publications?assetId=components%2Fbutton&limit=1',
      headers: { authorization: 'Bearer valid-session-token' },
    });
    const firstBody = JSON.parse(first.body) as {
      versions: readonly { version: string }[];
      nextCursor: string;
    };
    const decodedCursor = JSON.parse(
      Buffer.from(firstBody.nextCursor, 'base64url').toString('utf8'),
    );

    const second = await send(port, {
      method: 'GET',
      path: `/v1/organizations/org_1/publications?assetId=components%2Fbutton&limit=1&cursor=${firstBody.nextCursor}`,
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(first.status).toBe(200);
    expect(first.headers['cache-control']).toBe('private, no-store');
    expect(first.headers.vary).toBe('Authorization');
    expect(firstBody.versions.map((version) => version.version)).toEqual(['1.2.0']);
    expect(decodedCursor).toEqual(nextCursor);
    expect(listVersions).toHaveBeenNthCalledWith(1, 'org_1', 'components/button', { limit: 1 });
    expect(listVersions).toHaveBeenNthCalledWith(2, 'org_1', 'components/button', {
      limit: 1,
      cursor: nextCursor,
    });
    expect(second.status).toBe(200);
  });

  it('rejects malformed publication history queries before reading storage', async () => {
    const listVersions = vi.fn();
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'member-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: permission === 'private_assets.read',
              permission,
              reason: 'allowed' as const,
            })),
        ),
      },
      publicationStore: { getVersion: vi.fn(), listVersions },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/publications?assetId=components%2Fbutton&cursor=',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(400);
    expect(JSON.parse(response.body)).toEqual({ error: 'publication_history_query_invalid' });
    expect(listVersions).not.toHaveBeenCalled();
  });

  it('reads an immutable publication only after private asset authorization', async () => {
    const publication = {
      id: 'publication_private',
      organizationId: 'org_1',
      assetId: 'components/button',
      version: '1.2.0',
      publisher: 'acme',
      actorUserId: 'publisher-user',
      source: {
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        url: 'https://github.com/acme/assets',
        requestedRef: 'v1.2.0',
        commitSha: 'a'.repeat(40),
      },
      manifestPath: 'assets/button/asset.json',
      manifest: { id: 'components/button', version: '1.2.0', publisher: 'acme' },
      artifactIntegrity: 'sha256-verified',
      artifactSize: 128,
      publishedAt: '2026-12-24T12:00:00.000Z',
      files: [
        {
          path: 'assets/button/src/index.ts',
          content: 'export const button = true;\n',
          integrity: 'sha256-file',
          size: 28,
        },
      ],
    };
    const getVersion = vi.fn(async () => publication);
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'private_assets.read',
          permission,
          reason:
            permission === 'private_assets.read'
              ? ('allowed' as const)
              : ('permission_denied' as const),
        })),
    );
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'member-user' })),
      membershipService: { authorizeMany },
      publicationStore: { getVersion },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/publications/components%2Fbutton/1.2.0',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers.vary).toBe('Authorization');
    expect(authorizeMany).toHaveBeenCalledWith({ organizationId: 'org_1', userId: 'member-user' }, [
      'private_assets.read',
    ]);
    expect(getVersion).toHaveBeenCalledWith('org_1', 'components/button', '1.2.0');
    expect(JSON.parse(response.body)).toMatchObject({
      publication: {
        id: 'publication_private',
        manifest: { id: 'components/button' },
        source: { commitSha: 'a'.repeat(40) },
        files: [
          {
            path: 'assets/button/src/index.ts',
            content: 'export const button = true;\n',
          },
        ],
      },
    });
  });

  it('denies private publication reads before touching storage', async () => {
    const getVersion = vi.fn();
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: false,
          permission,
          reason: 'permission_denied' as const,
        })),
    );
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'unprivileged-user' })),
      membershipService: { authorizeMany },
      publicationStore: { getVersion },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/publications/components%2Fbutton/1.2.0',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(403);
    expect(JSON.parse(response.body)).toEqual({ error: 'organization_access_denied' });
    expect(getVersion).not.toHaveBeenCalled();
  });

  it('does not disclose whether a private publication exists outside its organization', async () => {
    const getVersion = vi.fn(async () => undefined);
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'member-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: permission === 'private_assets.read',
              permission,
              reason: 'allowed' as const,
            })),
        ),
      },
      publicationStore: { getVersion },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/organizations/org_1/publications/components%2Fbutton/9.9.9',
      headers: { authorization: 'Bearer valid-session-token' },
    });

    expect(response.status).toBe(404);
    expect(JSON.parse(response.body)).toEqual({ error: 'publication_not_found' });
  });

  it('rejects malformed publication request fields before source resolution', async () => {
    const publish = vi.fn();
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'publisher-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: permission === 'assets.publish',
              permission,
              reason: 'allowed' as const,
            })),
        ),
      },
      publicationWorkflow: { publish },
    });

    const response = await send(port, {
      method: 'POST',
      path: '/v1/organizations/org_1/publications',
      headers: { authorization: 'Bearer valid-session-token' },
      body: JSON.stringify({
        accountConnectionId: 'connection_1',
        repositoryId: '987654',
        owner: 'acme',
        name: 'assets',
        ref: 'main',
        manifestPaths: ['**/*.json'],
      }),
    });

    expect(response.status).toBe(400);
    expect(JSON.parse(response.body)).toEqual({ error: 'publication_request_invalid' });
    expect(publish).not.toHaveBeenCalled();
  });

  it('changes asset visibility only with the dedicated organization permission', async () => {
    const setVisibility = vi.fn(
      async (input: {
        organizationId: string;
        assetId: string;
        publisher: string;
        visibility: 'private' | 'public';
        actorUserId: string;
      }) => ({ ...input, updatedAt: '2026-12-26T10:00:00.000Z' }),
    );
    const authorizeMany = vi.fn(
      async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
        permissions.map((permission) => ({
          allowed: permission === 'assets.visibility.manage',
          permission,
          reason: 'allowed' as const,
        })),
    );
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'organization-owner' })),
      membershipService: { authorizeMany },
      publicationStore: { getVersion: vi.fn(), setVisibility },
    });

    const response = await send(port, {
      method: 'PUT',
      path: '/v1/organizations/org_1/assets/components%2Fbutton/visibility',
      headers: {
        authorization: 'Bearer valid-session-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ publisher: 'acme', visibility: 'public' }),
    });

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers.vary).toBe('Authorization');
    expect(authorizeMany).toHaveBeenCalledWith(
      { organizationId: 'org_1', userId: 'organization-owner' },
      ['assets.visibility.manage'],
    );
    expect(setVisibility).toHaveBeenCalledWith({
      organizationId: 'org_1',
      assetId: 'components/button',
      publisher: 'acme',
      visibility: 'public',
      actorUserId: 'organization-owner',
    });
    expect(JSON.parse(response.body)).toMatchObject({
      visibility: { assetId: 'components/button', visibility: 'public' },
    });
  });

  it('returns a conflict when another organization already owns a public asset identity', async () => {
    const conflict = Object.assign(new Error('duplicate public publisher asset identity'), {
      code: '23505',
    });
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'organization-owner' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: true,
              permission,
              reason: 'allowed' as const,
            })),
        ),
      },
      publicationStore: {
        getVersion: vi.fn(),
        setVisibility: vi.fn(async () => {
          throw conflict;
        }),
      },
    });

    const response = await send(port, {
      method: 'PUT',
      path: '/v1/organizations/org_2/assets/components%2Fbutton/visibility',
      headers: {
        authorization: 'Bearer valid-session-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ publisher: 'acme', visibility: 'public' }),
    });

    expect(response.status).toBe(409);
    expect(JSON.parse(response.body)).toEqual({ error: 'public_asset_identity_conflict' });
  });

  it('does not allow publishers or members without visibility permission to expose assets', async () => {
    const setVisibility = vi.fn();
    const port = await startTestServer({
      sessionVerifier: vi.fn(async () => ({ userId: 'publisher-user' })),
      membershipService: {
        authorizeMany: vi.fn(
          async (_actor: MembershipActor, permissions: readonly OrganizationPermission[]) =>
            permissions.map((permission) => ({
              allowed: false,
              permission,
              reason: 'permission_denied' as const,
            })),
        ),
      },
      publicationStore: { getVersion: vi.fn(), setVisibility },
    });

    const response = await send(port, {
      method: 'PUT',
      path: '/v1/organizations/org_1/assets/components%2Fbutton/visibility',
      headers: {
        authorization: 'Bearer valid-session-token',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ publisher: 'acme', visibility: 'public' }),
    });

    expect(response.status).toBe(403);
    expect(setVisibility).not.toHaveBeenCalled();
  });

  it('serves a public asset detail projection without exposing private source provenance', async () => {
    const getPublicAsset = vi.fn(async () => ({
      id: 'publication_latest',
      organizationId: 'internal_org_id',
      assetId: 'components/button',
      version: '1.2.0',
      publisher: 'acme',
      actorUserId: 'internal_user_id',
      source: {
        accountConnectionId: 'internal_connection',
        repositoryId: 'private-repository',
        owner: 'acme',
        name: 'private-source-repository',
        commitSha: 'a'.repeat(40),
      },
      manifestPath: 'assets/button/asset.json',
      manifest: { id: 'components/button', version: '1.2.0', publisher: 'acme' },
      artifactIntegrity: 'sha256-public',
      artifactSize: 128,
      publishedAt: '2026-12-24T12:00:00.000Z',
      files: [
        {
          path: 'src/index.ts',
          content: 'export const button = true;',
          integrity: 'sha256-file',
          size: 28,
        },
      ],
    }));
    const port = await startTestServer({
      publicationStore: { getVersion: vi.fn(), getPublicAsset },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/public/assets/acme/components%2Fbutton',
    });

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(getPublicAsset).toHaveBeenCalledWith('acme', 'components/button');
    expect(JSON.parse(response.body)).toMatchObject({
      asset: {
        assetId: 'components/button',
        publisher: 'acme',
        latestVersion: '1.2.0',
        manifest: { id: 'components/button', version: '1.2.0' },
      },
    });
    expect(response.body).not.toContain('internal_org_id');
    expect(response.body).not.toContain('internal_user_id');
    expect(response.body).not.toContain('private-source-repository');
    expect(response.body).not.toContain('accountConnectionId');
    expect(response.body).not.toContain('files');
  });

  it('lists public catalog assets with filters and an opaque keyset cursor', async () => {
    const nextCursor = {
      publishedAt: '2026-12-24T11:00:00.000Z',
      id: 'publication_older',
    };
    const listPublicAssets = vi.fn(async () => ({
      items: [
        {
          id: 'ui/button',
          category: 'ui',
          name: 'Button',
          description: 'An accessible button primitive.',
          version: '1.2.0',
          publisher: 'acme',
          status: 'community',
          targets: [{ language: 'typescript', framework: 'react' }],
          license: 'MIT',
          artifactIntegrity: 'sha256-public',
          artifactSize: 128,
          publishedAt: '2026-12-24T12:00:00.000Z',
        },
      ],
      nextCursor,
    }));
    const port = await startTestServer({
      publicationStore: { getVersion: vi.fn(), listPublicAssets },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/public/assets?q=button&category=ui&publisher=acme&limit=1',
    });
    const body = JSON.parse(response.body) as {
      assets: readonly { id: string; name: string }[];
      nextCursor: string;
    };

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(body.assets).toEqual([
      expect.objectContaining({ id: 'ui/button', name: 'Button', publisher: 'acme' }),
    ]);
    expect(JSON.parse(Buffer.from(body.nextCursor, 'base64url').toString('utf8'))).toEqual(
      nextCursor,
    );
    expect(listPublicAssets).toHaveBeenCalledWith({
      query: 'button',
      category: 'ui',
      publisher: 'acme',
      limit: 1,
    });
    expect(response.body).not.toContain('organizationId');
    expect(response.body).not.toContain('repositoryId');
  });

  it('rejects malformed public catalog filters before querying persistence', async () => {
    const listPublicAssets = vi.fn();
    const port = await startTestServer({
      publicationStore: { getVersion: vi.fn(), listPublicAssets },
    });

    const invalidCategory = await send(port, {
      method: 'GET',
      path: '/v1/public/assets?category=private',
    });
    const duplicateLimit = await send(port, {
      method: 'GET',
      path: '/v1/public/assets?limit=10&limit=20',
    });

    expect(invalidCategory.status).toBe(400);
    expect(duplicateLimit.status).toBe(400);
    expect(listPublicAssets).not.toHaveBeenCalled();
  });

  it('serves an exact public immutable version without exposing private organization provenance', async () => {
    const publication = {
      id: 'publication_public',
      organizationId: 'internal_org_id',
      assetId: 'components/button',
      version: '1.2.0',
      publisher: 'acme',
      actorUserId: 'internal_user_id',
      source: {
        accountConnectionId: 'internal_connection',
        repositoryId: '987654',
        owner: 'acme',
        name: 'private-source-repository',
        url: 'https://github.com/acme/private-source-repository',
        requestedRef: 'v1.2.0',
        commitSha: 'a'.repeat(40),
      },
      manifestPath: 'assets/button/asset.json',
      manifest: { id: 'components/button', version: '1.2.0', publisher: 'acme' },
      artifactIntegrity: 'sha256-public',
      artifactSize: 128,
      publishedAt: '2026-12-24T12:00:00.000Z',
      files: [
        {
          path: 'src/index.ts',
          content: 'export const button = true;',
          integrity: 'sha256-file',
          size: 28,
        },
      ],
    };
    const getPublicVersion = vi.fn(async () => publication);
    const port = await startTestServer({
      publicationStore: { getVersion: vi.fn(), getPublicVersion },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/public/assets/acme/components%2Fbutton/versions/1.2.0',
    });

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(getPublicVersion).toHaveBeenCalledWith('acme', 'components/button', '1.2.0');
    expect(JSON.parse(response.body)).toMatchObject({
      publication: {
        assetId: 'components/button',
        publisher: 'acme',
        version: '1.2.0',
        files: [{ path: 'src/index.ts', content: 'export const button = true;' }],
      },
    });
    expect(response.body).not.toContain('internal_org_id');
    expect(response.body).not.toContain('internal_user_id');
    expect(response.body).not.toContain('private-source-repository');
    expect(response.body).not.toContain('accountConnectionId');
  });

  it('returns not found for a private version on the anonymous distribution route', async () => {
    const getPublicVersion = vi.fn(async () => undefined);
    const port = await startTestServer({
      publicationStore: { getVersion: vi.fn(), getPublicVersion },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/public/assets/acme/components%2Fbutton/versions/1.2.0',
    });

    expect(response.status).toBe(404);
    expect(JSON.parse(response.body)).toEqual({ error: 'publication_not_found' });
  });

  it('lists only public version metadata and preserves the opaque pagination cursor', async () => {
    const nextCursor = {
      publishedAt: '2026-12-24T11:00:00.000Z',
      id: 'publication_older',
    };
    const listPublicVersions = vi.fn(async () => ({
      items: [
        {
          id: 'publication_public',
          organizationId: 'internal_org_id',
          assetId: 'components/button',
          version: '1.2.0',
          publisher: 'acme',
          artifactIntegrity: 'sha256-public',
          artifactSize: 128,
          publishedAt: '2026-12-24T12:00:00.000Z',
          source: {
            repositoryId: 'private-repository',
            owner: 'acme',
            name: 'private',
            commitSha: 'a'.repeat(40),
          },
        },
      ],
      nextCursor,
    }));
    const port = await startTestServer({
      publicationStore: { getVersion: vi.fn(), listPublicVersions },
    });

    const response = await send(port, {
      method: 'GET',
      path: '/v1/public/assets/acme/components%2Fbutton/versions?limit=1',
    });
    const body = JSON.parse(response.body) as {
      versions: readonly { version: string }[];
      nextCursor: string;
    };
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(body.versions.map((item) => item.version)).toEqual(['1.2.0']);
    expect(JSON.parse(Buffer.from(body.nextCursor, 'base64url').toString('utf8'))).toEqual(
      nextCursor,
    );
    expect(listPublicVersions).toHaveBeenCalledWith('acme', 'components/button', { limit: 1 });
    expect(response.body).not.toContain('internal_org_id');
    expect(response.body).not.toContain('private-repository');
  });

  it('serves health checks and rejects unknown routes', async () => {
    const port = await startTestServer();

    const health = await send(port, { method: 'GET', path: '/healthz' });
    const missing = await send(port, { method: 'GET', path: '/unknown' });

    expect(health.status).toBe(200);
    expect(JSON.parse(health.body)).toEqual({ status: 'ok', service: 'registry-api' });
    expect(missing.status).toBe(404);
    expect(JSON.parse(missing.body)).toEqual({ error: 'not_found' });
  });
});
