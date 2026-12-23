import type { IncomingMessage, ServerResponse } from 'node:http';

import {
  createGitHubWebhookHandler,
  GitHubIntegrationError,
  InMemoryWebhookDeliveryStore,
  loadWebhookReceiverConfig,
} from '@simplify-dev/github';
import type {
  GitHubAccountConnectionService,
  WebhookDeliveryStore,
  WebhookEventPort,
} from '@simplify-dev/github';
import {
  createOrganizationStore,
  createWebhookDeliveryStore,
} from '@simplify-dev/server-persistence/server';
import {
  ORGANIZATION_PERMISSIONS,
  OrganizationMembershipService,
} from '@simplify-dev/organizations';

import {
  createSessionTokenVerifier,
  loadSessionTokenConfig,
  SessionAuthenticationError,
} from './auth.js';

export const MAX_PAYLOAD_BYTES = 1_000_000;

export interface CreateRequestHandlerOptions {
  /** Defaults to process.env; injectable so the webhook-only path is testable. */
  readonly env?: NodeJS.ProcessEnv;
  readonly deliveryStore?: WebhookDeliveryStore;
  readonly eventHandlers?: WebhookEventPort;
  readonly sessionVerifier?: (token: string) => Promise<{ readonly userId: string }>;
  readonly membershipService?: Pick<OrganizationMembershipService, 'authorizeMany'>;
  readonly githubAccountService?: Pick<
    GitHubAccountConnectionService,
    'inspect' | 'disconnect' | 'listRepositories'
  >;
}

interface ErrorMapping {
  readonly status: number;
  readonly error: string;
  readonly payloadTooLarge: boolean;
}

function mapError(error: unknown): ErrorMapping {
  if (error instanceof GitHubIntegrationError) {
    switch (error.code) {
      case 'signature_invalid':
        return { status: 401, error: 'invalid_signature', payloadTooLarge: false };
      case 'payload_invalid':
        return { status: 400, error: 'invalid_payload', payloadTooLarge: false };
      case 'payload_too_large':
        return { status: 400, error: 'invalid_payload', payloadTooLarge: true };
      case 'config_missing':
        return { status: 500, error: 'github_app_not_configured', payloadTooLarge: false };
      default:
        return { status: 500, error: 'internal_error', payloadTooLarge: false };
    }
  }
  return { status: 500, error: 'internal_error', payloadTooLarge: false };
}

function sendJson(
  response: ServerResponse,
  statusCode: number,
  body: unknown,
  closeConnection = false,
): void {
  const payload = JSON.stringify(body);
  response.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(payload),
    ...(closeConnection ? { Connection: 'close' } : {}),
  });
  response.end(payload);
}

function collectBody(request: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let length = 0;
    let overflowed = false;

    request.on('data', (chunk: Buffer) => {
      if (overflowed) return;
      length += chunk.length;
      if (length > MAX_PAYLOAD_BYTES) {
        overflowed = true;
        request.pause();
        reject(
          new GitHubIntegrationError(
            'payload_too_large',
            `Webhook payload exceeds the ${MAX_PAYLOAD_BYTES} byte limit.`,
          ),
        );
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (!overflowed) resolve(Buffer.concat(chunks));
    });
    request.on('error', (error: unknown) => {
      if (!overflowed) reject(error);
    });
  });
}

/**
 * Builds the HTTP request handler for the registry API.
 *
 * Production webhook ingestion requires DATABASE_URL unless a durable store is
 * injected explicitly. The in-memory adapter remains available for isolated
 * local development and tests only.
 */
export function createRequestHandler(options: CreateRequestHandlerOptions = {}) {
  const env = options.env ?? process.env;
  if (!options.deliveryStore && env.NODE_ENV === 'production' && !env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required for durable production webhook delivery tracking.');
  }

  const deliveryStore =
    options.deliveryStore ??
    (env.DATABASE_URL
      ? createWebhookDeliveryStore(env.DATABASE_URL)
      : new InMemoryWebhookDeliveryStore());
  let handler: ReturnType<typeof createGitHubWebhookHandler> | undefined;
  let sessionVerifier = options.sessionVerifier;
  let membershipService = options.membershipService;
  const githubAccountService = options.githubAccountService;

  function resolveSessionVerifier() {
    if (!sessionVerifier) {
      sessionVerifier = createSessionTokenVerifier(loadSessionTokenConfig(env));
    }
    return sessionVerifier;
  }

  function resolveMembershipService() {
    if (!membershipService) {
      if (!env.DATABASE_URL)
        throw new Error('DATABASE_URL is required for organization authorization.');
      membershipService = new OrganizationMembershipService({
        store: createOrganizationStore(env.DATABASE_URL),
      });
    }
    return membershipService;
  }

  function resolveHandler() {
    if (!handler) {
      const config = loadWebhookReceiverConfig(env);
      handler = createGitHubWebhookHandler({
        secret: config.webhookSecret,
        deliveryStore,
        ...(options.eventHandlers ? { eventHandlers: options.eventHandlers } : {}),
      });
    }
    return handler;
  }

  return async function requestHandler(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const { url } = request;

    if (url === '/healthz' && request.method === 'GET') {
      sendJson(response, 200, { status: 'ok', service: 'registry-api' });
      return;
    }

    const accessMatch = url?.match(/^\/v1\/organizations\/([^/?]+)\/access(?:\?.*)?$/);
    if (accessMatch && request.method === 'GET') {
      const authorization = request.headers.authorization;
      const bearer =
        typeof authorization === 'string'
          ? authorization.match(/^Bearer\s+(.+)$/i)?.[1]
          : undefined;
      if (!bearer) {
        sendJson(response, 401, { error: 'authentication_required' });
        return;
      }
      try {
        const identity = await resolveSessionVerifier()(bearer);
        const organizationId = decodeURIComponent(accessMatch[1]!);
        const service = resolveMembershipService();
        const decisions = await service.authorizeMany(
          { organizationId, userId: identity.userId },
          ORGANIZATION_PERMISSIONS,
        );
        const membership = decisions.find((decision) => decision.membership)?.membership;
        if (!membership) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        const permissions = Object.fromEntries(
          decisions.map((decision) => [decision.permission, decision.allowed]),
        );
        sendJson(response, 200, {
          organizationId,
          membership: { role: membership.role, status: membership.status },
          permissions,
        });
        return;
      } catch (error) {
        if (error instanceof SessionAuthenticationError) {
          sendJson(response, error.code === 'verification_unavailable' ? 503 : 401, {
            error:
              error.code === 'verification_unavailable'
                ? 'identity_provider_unavailable'
                : 'invalid_token',
          });
          return;
        }
        sendJson(response, 503, { error: 'organization_authorization_unavailable' });
        return;
      }
    }

    const githubMatch = url?.match(
      /^\\/v1\\/organizations\\/([^/?]+)\\/github\\/(connection|repositories)(?:\\?.*)?$/,
    );
    if (githubMatch && (request.method === 'GET' || request.method === 'DELETE')) {
      const authorization = request.headers.authorization;
      const bearer =
        typeof authorization === 'string'
          ? authorization.match(/^Bearer\\s+(.+)$/i)?.[1]
          : undefined;
      if (!bearer) {
        sendJson(response, 401, { error: 'authentication_required' });
        return;
      }

      try {
        const identity = await resolveSessionVerifier()(bearer);
        const organizationId = decodeURIComponent(githubMatch[1]!);
        const resource = githubMatch[2]!;
        const permission =
          request.method === 'DELETE' ? 'github.account.disconnect' : 'github.account.read';
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId, userId: identity.userId },
          [permission],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        if (!githubAccountService) {
          sendJson(response, 503, { error: 'github_account_integration_unavailable' });
          return;
        }

        response.setHeader('Cache-Control', 'private, no-store');
        if (resource === 'connection' && request.method === 'GET') {
          const connection = await githubAccountService.inspect(organizationId);
          sendJson(response, 200, {
            connection: {
              id: connection.id,
              organizationId: connection.organizationId,
              accountLogin: connection.accountLogin,
              accountType: connection.accountType,
              status: connection.status,
              connectedAt: connection.connectedAt,
              updatedAt: connection.updatedAt,
              ...(connection.disconnectedAt
                ? { disconnectedAt: connection.disconnectedAt }
                : {}),
            },
          });
          return;
        }
        if (resource === 'repositories' && request.method === 'GET') {
          const repositories = await githubAccountService.listRepositories(organizationId);
          sendJson(response, 200, {
            repositories: repositories.map((repository) => ({
              repositoryId: repository.repositoryId,
              owner: repository.owner,
              name: repository.name,
              fullName: repository.fullName,
              url: repository.url,
              defaultBranch: repository.defaultBranch,
              visibility: repository.visibility,
            })),
          });
          return;
        }
        if (resource === 'connection' && request.method === 'DELETE') {
          const connection = await githubAccountService.disconnect(organizationId);
          sendJson(response, 200, {
            disconnected: true,
            connection: {
              id: connection.id,
              organizationId: connection.organizationId,
              accountLogin: connection.accountLogin,
              accountType: connection.accountType,
              status: connection.status,
              disconnectedAt: connection.disconnectedAt,
            },
          });
          return;
        }
      } catch (error) {
        if (error instanceof SessionAuthenticationError) {
          sendJson(response, error.code === 'verification_unavailable' ? 503 : 401, {
            error:
              error.code === 'verification_unavailable'
                ? 'identity_provider_unavailable'
                : 'invalid_token',
          });
          return;
        }
        if (error instanceof GitHubIntegrationError) {
          if (error.code === 'account_connection_not_found') {
            sendJson(response, 404, { error: 'github_account_not_connected' });
            return;
          }
          if (error.code === 'account_connection_inactive') {
            sendJson(response, 409, { error: 'github_account_connection_inactive' });
            return;
          }
          sendJson(response, 503, { error: 'github_account_integration_unavailable' });
          return;
        }
        sendJson(response, 503, { error: 'organization_authorization_unavailable' });
        return;
      }
    }

    if (url === '/webhooks/github' && request.method === 'POST') {
      try {
        const body = await collectBody(request);
        const result = await resolveHandler().handle(
          body.toString('utf8'),
          request.headers as Record<string, string | string[] | undefined>,
        );
        sendJson(response, 200, {
          accepted: true,
          deliveryId: result.deliveryId,
          event: result.event,
          status: result.status,
          ...(result.stableReleaseCandidate ? { stableReleaseCandidate: true } : {}),
          ...(result.action ? { action: result.action } : {}),
        });
        return;
      } catch (error) {
        const mapping = mapError(error);
        sendJson(response, mapping.status, { error: mapping.error }, mapping.payloadTooLarge);
        if (mapping.payloadTooLarge) {
          response.once('finish', () => request.destroy());
        }
        return;
      }
    }

    sendJson(response, 404, { error: 'not_found' });
  };
}
