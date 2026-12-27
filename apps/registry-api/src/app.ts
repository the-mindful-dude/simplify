import type { IncomingMessage, ServerResponse } from 'node:http';

import {
  createGitHubWebhookHandler,
  GitHubIntegrationError,
  InMemoryWebhookDeliveryStore,
  buildGitHubAppInstallationUrl,
  loadWebhookReceiverConfig,
} from '@simplify-dev/github';
import type {
  GitHubAccountConnectionService,
  GitHubInstallationStateService,
  WebhookDeliveryStore,
  WebhookEventPort,
} from '@simplify-dev/github';
import {
  createOrganizationStore,
  createWebhookDeliveryStore,
} from '@simplify-dev/server-persistence/server';
import type {
  PublicationStore,
  PublicationVersionCursor,
  PublishAssetVersionResult,
} from '@simplify-dev/server-persistence/server';
import type { PublishAssetRequest } from './publication-workflow.js';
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
  > &
    Partial<Pick<GitHubAccountConnectionService, 'connectInstallation'>>;
  readonly installationStateService?: Pick<GitHubInstallationStateService, 'create' | 'consume'>;
  readonly publicationWorkflow?: {
    publish(request: PublishAssetRequest): Promise<PublishAssetVersionResult>;
  };
  readonly publicationStore?: Pick<PublicationStore, 'getVersion'> &
    Partial<
      Pick<
        PublicationStore,
        | 'listVersions'
        | 'setVisibility'
        | 'getPublicAsset'
        | 'getPublicVersion'
        | 'listPublicVersions'
          | 'listPublicAssets'
      >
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

function decodePublicationCursor(value: string): PublicationVersionCursor {
  if (!/^[A-Za-z0-9_-]{1,2048}$/.test(value)) {
    throw new TypeError('Invalid publication history cursor.');
  }
  try {
    const decoded = Buffer.from(value, 'base64url').toString('utf8');
    if (Buffer.from(decoded, 'utf8').toString('base64url') !== value) {
      throw new TypeError('Invalid publication history cursor.');
    }
    const parsed = JSON.parse(decoded) as Record<string, unknown>;
    if (
      !parsed ||
      Array.isArray(parsed) ||
      typeof parsed !== 'object' ||
      Object.keys(parsed).length !== 2 ||
      typeof parsed.publishedAt !== 'string' ||
      typeof parsed.id !== 'string' ||
      parsed.id.length === 0 ||
      parsed.id.length > 128
    ) {
      throw new TypeError('Invalid publication history cursor.');
    }
    const date = new Date(parsed.publishedAt);
    if (Number.isNaN(date.getTime()) || date.toISOString() !== parsed.publishedAt) {
      throw new TypeError('Invalid publication history cursor.');
    }
    return { publishedAt: parsed.publishedAt, id: parsed.id };
  } catch (error) {
    if (error instanceof TypeError) throw error;
    throw new TypeError('Invalid publication history cursor.');
  }
}

function encodePublicationCursor(cursor: PublicationVersionCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url');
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
  const installationStateService = options.installationStateService;
  const publicationWorkflow = options.publicationWorkflow;
  const publicationStore = options.publicationStore;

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

    const publicCatalogMatch = url?.match(/^\/v1\/public\/assets(?:\?.*)?$/);
    if (publicCatalogMatch && request.method === 'GET') {
      try {
        const query = new URL(url!, 'http://registry-api.local').searchParams;
        const allowedParameters = new Set(['q', 'category', 'publisher', 'limit', 'cursor']);
        if ([...query.keys()].some((key) => !allowedParameters.has(key))) {
          sendJson(response, 400, { error: 'public_catalog_query_invalid' });
          return;
        }
        const values = {
          q: query.getAll('q'),
          category: query.getAll('category'),
          publisher: query.getAll('publisher'),
          limit: query.getAll('limit'),
          cursor: query.getAll('cursor'),
        };
        if (
          Object.values(values).some((entries) => entries.length > 1) ||
          (values.q[0] !== undefined && values.q[0].length > 100) ||
          (values.publisher[0] !== undefined &&
            (!values.publisher[0]!.trim() || values.publisher[0]!.length > 256))
        ) {
          sendJson(response, 400, { error: 'public_catalog_query_invalid' });
          return;
        }
        const categoryValue = values.category[0];
        const allowedCategories = [
          'ui',
          'blocks',
          'logic',
          'integrations',
          'recipes',
          'templates',
        ] as const;
        if (
          categoryValue !== undefined &&
          !allowedCategories.some((item) => item === categoryValue)
        ) {
          sendJson(response, 400, { error: 'public_catalog_query_invalid' });
          return;
        }
        const rawLimit = values.limit[0] ?? '24';
        if (!/^[1-9][0-9]*$/.test(rawLimit) || Number(rawLimit) > 50) {
          sendJson(response, 400, { error: 'public_catalog_query_invalid' });
          return;
        }
        const cursor = values.cursor[0] ? decodePublicationCursor(values.cursor[0]) : undefined;
        if (!publicationStore?.listPublicAssets) {
          sendJson(response, 503, { error: 'public_catalog_unavailable' });
          return;
        }

        const page = await publicationStore.listPublicAssets({
          ...(values.q[0] ? { query: values.q[0] } : {}),
          ...(categoryValue
            ? { category: categoryValue as (typeof allowedCategories)[number] }
            : {}),
          ...(values.publisher[0] ? { publisher: values.publisher[0] } : {}),
          limit: Number(rawLimit),
          ...(cursor ? { cursor } : {}),
        });
        response.setHeader('Cache-Control', 'no-store');
        sendJson(response, 200, {
          assets: page.items,
          nextCursor: page.nextCursor ? encodePublicationCursor(page.nextCursor) : null,
        });
      } catch (error) {
        if (error instanceof URIError || error instanceof TypeError) {
          sendJson(response, 400, { error: 'public_catalog_query_invalid' });
          return;
        }
        sendJson(response, 503, { error: 'public_catalog_unavailable' });
      }
      return;
    }

    const publicAssetMatch = url?.match(/^\/v1\/public\/assets\/([^/?]+)\/([^/?]+)(?:\?.*)?$/);
    if (publicAssetMatch && request.method === 'GET') {
      try {
        const publisher = decodeURIComponent(publicAssetMatch[1]!);
        const assetId = decodeURIComponent(publicAssetMatch[2]!);
        const query = new URL(url!, 'http://registry-api.local').searchParams;
        if (
          !publisher ||
          !assetId ||
          publisher.length > 256 ||
          assetId.length > 256 ||
          [...query.keys()].length > 0
        ) {
          sendJson(response, 400, { error: 'publication_reference_invalid' });
          return;
        }
        if (!publicationStore?.getPublicAsset) {
          sendJson(response, 503, { error: 'public_publication_read_unavailable' });
          return;
        }
        const publication = await publicationStore.getPublicAsset(publisher, assetId);
        response.setHeader('Cache-Control', 'no-store');
        if (!publication) {
          sendJson(response, 404, { error: 'publication_not_found' });
          return;
        }
        sendJson(response, 200, {
          asset: {
            assetId: publication.assetId,
            publisher: publication.publisher,
            latestVersion: publication.version,
            manifestPath: publication.manifestPath,
            manifest: publication.manifest,
            artifactIntegrity: publication.artifactIntegrity,
            artifactSize: publication.artifactSize,
            publishedAt: publication.publishedAt,
          },
        });
      } catch (error) {
        if (error instanceof URIError) {
          sendJson(response, 400, { error: 'publication_reference_invalid' });
          return;
        }
        sendJson(response, 503, { error: 'public_publication_read_unavailable' });
      }
      return;
    }

    const publicVersionListMatch = url?.match(
      /^\/v1\/public\/assets\/([^/?]+)\/([^/?]+)\/versions(?:\?.*)?$/,
    );
    if (publicVersionListMatch && request.method === 'GET') {
      try {
        const publisher = decodeURIComponent(publicVersionListMatch[1]!);
        const assetId = decodeURIComponent(publicVersionListMatch[2]!);
        const query = new URL(url!, 'http://registry-api.local').searchParams;
        if (
          !publisher ||
          !assetId ||
          publisher.length > 256 ||
          assetId.length > 256 ||
          [...query.keys()].some((key) => key !== 'limit' && key !== 'cursor') ||
          query.getAll('limit').length > 1 ||
          query.getAll('cursor').length > 1
        ) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        const rawLimit = query.get('limit') ?? '20';
        if (!/^[1-9][0-9]*$/.test(rawLimit) || Number(rawLimit) > 50) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        const cursorValue = query.get('cursor');
        const cursor = cursorValue === null ? undefined : decodePublicationCursor(cursorValue);
        if (!publicationStore?.listPublicVersions) {
          sendJson(response, 503, { error: 'public_publication_read_unavailable' });
          return;
        }
        const page = await publicationStore.listPublicVersions(publisher, assetId, {
          limit: Number(rawLimit),
          ...(cursor ? { cursor } : {}),
        });
        response.setHeader('Cache-Control', 'no-store');
        sendJson(response, 200, {
          versions: page.items.map((item) => ({
            assetId: item.assetId,
            publisher: item.publisher,
            version: item.version,
            artifactIntegrity: item.artifactIntegrity,
            artifactSize: item.artifactSize,
            publishedAt: item.publishedAt,
          })),
          nextCursor: page.nextCursor ? encodePublicationCursor(page.nextCursor) : null,
        });
      } catch (error) {
        if (error instanceof URIError || error instanceof TypeError) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        sendJson(response, 503, { error: 'public_publication_read_unavailable' });
      }
      return;
    }

    const publicVersionMatch = url?.match(
      /^\/v1\/public\/assets\/([^/?]+)\/([^/?]+)\/versions\/([^/?]+)(?:\?.*)?$/,
    );
    if (publicVersionMatch && request.method === 'GET') {
      try {
        const publisher = decodeURIComponent(publicVersionMatch[1]!);
        const assetId = decodeURIComponent(publicVersionMatch[2]!);
        const version = decodeURIComponent(publicVersionMatch[3]!);
        if (
          !publisher ||
          !assetId ||
          !version ||
          publisher.length > 256 ||
          assetId.length > 256 ||
          version.length > 128
        ) {
          sendJson(response, 400, { error: 'publication_reference_invalid' });
          return;
        }
        if (!publicationStore?.getPublicVersion) {
          sendJson(response, 503, { error: 'public_publication_read_unavailable' });
          return;
        }
        const publication = await publicationStore.getPublicVersion(publisher, assetId, version);
        response.setHeader('Cache-Control', 'no-store');
        if (!publication) {
          sendJson(response, 404, { error: 'publication_not_found' });
          return;
        }
        sendJson(response, 200, {
          publication: {
            assetId: publication.assetId,
            version: publication.version,
            publisher: publication.publisher,
            manifestPath: publication.manifestPath,
            manifest: publication.manifest,
            artifactIntegrity: publication.artifactIntegrity,
            artifactSize: publication.artifactSize,
            publishedAt: publication.publishedAt,
            files: publication.files,
          },
        });
      } catch (error) {
        if (error instanceof URIError) {
          sendJson(response, 400, { error: 'publication_reference_invalid' });
          return;
        }
        sendJson(response, 503, { error: 'public_publication_read_unavailable' });
      }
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

    const visibilityMatch = url?.match(
      /^\/v1\/organizations\/([^/?]+)\/assets\/([^/?]+)\/visibility(?:\?.*)?$/,
    );
    if (visibilityMatch && request.method === 'PUT') {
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
        const organizationId = decodeURIComponent(visibilityMatch[1]!);
        const assetId = decodeURIComponent(visibilityMatch[2]!);
        if (!assetId || assetId.length > 256) {
          sendJson(response, 400, { error: 'asset_visibility_request_invalid' });
          return;
        }
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId, userId: identity.userId },
          ['assets.visibility.manage'],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        if (!publicationStore?.setVisibility) {
          sendJson(response, 503, { error: 'asset_visibility_unavailable' });
          return;
        }

        let payload: unknown;
        try {
          payload = JSON.parse((await collectBody(request)).toString('utf8'));
        } catch {
          sendJson(response, 400, { error: 'asset_visibility_request_invalid' });
          return;
        }
        const requestBody =
          payload && typeof payload === 'object' && !Array.isArray(payload)
            ? (payload as Record<string, unknown>)
            : undefined;
        const publisher = requestBody?.publisher;
        const visibilityValue = requestBody?.visibility;
        if (
          !requestBody ||
          Object.keys(requestBody).length !== 2 ||
          Object.keys(requestBody).some((key) => key !== 'publisher' && key !== 'visibility') ||
          typeof publisher !== 'string' ||
          !publisher.trim() ||
          publisher.length > 256 ||
          (visibilityValue !== 'private' && visibilityValue !== 'public')
        ) {
          sendJson(response, 400, { error: 'asset_visibility_request_invalid' });
          return;
        }

        const visibility = await publicationStore.setVisibility({
          organizationId,
          assetId,
          publisher,
          visibility: visibilityValue,
          actorUserId: identity.userId,
        });
        response.setHeader('Cache-Control', 'private, no-store');
        response.setHeader('Vary', 'Authorization');
        if (!visibility) {
          sendJson(response, 404, { error: 'asset_not_found' });
          return;
        }
        sendJson(response, 200, { visibility });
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
        if (error instanceof URIError) {
          sendJson(response, 400, { error: 'asset_visibility_request_invalid' });
          return;
        }
        if (
          error &&
          typeof error === 'object' &&
          'code' in error &&
          (error as { code?: unknown }).code === '23505'
        ) {
          sendJson(response, 409, { error: 'public_asset_identity_conflict' });
          return;
        }
        sendJson(response, 503, { error: 'asset_visibility_unavailable' });
      }
      return;
    }

    const publicationListMatch = url?.match(
      /^\/v1\/organizations\/([^/?]+)\/publications(?:\?.*)?$/,
    );
    if (publicationListMatch && request.method === 'GET') {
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
        const organizationId = decodeURIComponent(publicationListMatch[1]!);
        const query = new URL(url!, 'http://registry-api.local').searchParams;
        const allowedParameters = new Set(['assetId', 'limit', 'cursor']);
        if ([...query.keys()].some((key) => !allowedParameters.has(key))) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        const assetIds = query.getAll('assetId');
        const limits = query.getAll('limit');
        const cursors = query.getAll('cursor');
        const assetId = assetIds[0];
        if (
          assetIds.length !== 1 ||
          typeof assetId !== 'string' ||
          assetId.length === 0 ||
          assetId.length > 256 ||
          limits.length > 1 ||
          cursors.length > 1
        ) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        const rawLimit = limits[0] ?? '20';
        if (!/^[1-9][0-9]*$/.test(rawLimit) || Number(rawLimit) > 50) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        const cursor = cursors.length === 1 ? decodePublicationCursor(cursors[0]!) : undefined;
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId, userId: identity.userId },
          ['private_assets.read'],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        if (!publicationStore?.listVersions) {
          sendJson(response, 503, { error: 'publication_history_unavailable' });
          return;
        }

        const page = await publicationStore.listVersions(organizationId, assetId, {
          limit: Number(rawLimit),
          ...(cursor ? { cursor } : {}),
        });
        response.setHeader('Cache-Control', 'private, no-store');
        response.setHeader('Vary', 'Authorization');
        sendJson(response, 200, {
          versions: page.items,
          nextCursor: page.nextCursor ? encodePublicationCursor(page.nextCursor) : null,
        });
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
        if (error instanceof URIError || error instanceof TypeError) {
          sendJson(response, 400, { error: 'publication_history_query_invalid' });
          return;
        }
        sendJson(response, 503, { error: 'publication_history_unavailable' });
      }
      return;
    }

    const publicationReadMatch = url?.match(
      /^\/v1\/organizations\/([^/?]+)\/publications\/([^/?]+)\/([^/?]+)(?:\?.*)?$/,
    );
    if (publicationReadMatch && request.method === 'GET') {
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
        const organizationId = decodeURIComponent(publicationReadMatch[1]!);
        const assetId = decodeURIComponent(publicationReadMatch[2]!);
        const version = decodeURIComponent(publicationReadMatch[3]!);
        if (!assetId || !version || assetId.length > 256 || version.length > 128) {
          sendJson(response, 400, { error: 'publication_reference_invalid' });
          return;
        }
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId, userId: identity.userId },
          ['private_assets.read'],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        if (!publicationStore) {
          sendJson(response, 503, { error: 'publication_read_unavailable' });
          return;
        }

        const publication = await publicationStore.getVersion(organizationId, assetId, version);
        response.setHeader('Cache-Control', 'private, no-store');
        response.setHeader('Vary', 'Authorization');
        if (!publication) {
          sendJson(response, 404, { error: 'publication_not_found' });
          return;
        }
        sendJson(response, 200, {
          publication: {
            id: publication.id,
            organizationId: publication.organizationId,
            assetId: publication.assetId,
            version: publication.version,
            publisher: publication.publisher,
            actorUserId: publication.actorUserId,
            manifestPath: publication.manifestPath,
            manifest: publication.manifest,
            artifactIntegrity: publication.artifactIntegrity,
            artifactSize: publication.artifactSize,
            publishedAt: publication.publishedAt,
            source: {
              accountConnectionId: publication.source.accountConnectionId,
              repositoryId: publication.source.repositoryId,
              owner: publication.source.owner,
              name: publication.source.name,
              url: publication.source.url,
              requestedRef: publication.source.requestedRef,
              commitSha: publication.source.commitSha,
            },
            files: publication.files,
          },
        });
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
        if (error instanceof URIError) {
          sendJson(response, 400, { error: 'publication_reference_invalid' });
          return;
        }
        sendJson(response, 503, { error: 'publication_read_unavailable' });
      }
      return;
    }

    const publicationMatch = url?.match(/^\/v1\/organizations\/([^/?]+)\/publications(?:\?.*)?$/);
    if (publicationMatch && request.method === 'POST') {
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
        const organizationId = decodeURIComponent(publicationMatch[1]!);
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId, userId: identity.userId },
          ['assets.publish'],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        if (!publicationWorkflow) {
          sendJson(response, 503, { error: 'publication_service_unavailable' });
          return;
        }

        let payload: unknown;
        try {
          payload = JSON.parse((await collectBody(request)).toString('utf8'));
        } catch (error) {
          if (error instanceof GitHubIntegrationError && error.code === 'payload_too_large') {
            sendJson(response, 413, { error: 'publication_request_too_large' }, true);
            response.once('finish', () => request.destroy());
            return;
          }
          sendJson(response, 400, { error: 'publication_request_invalid' });
          return;
        }

        const fields = [
          'accountConnectionId',
          'repositoryId',
          'owner',
          'name',
          'ref',
          'manifestPath',
        ] as const;
        if (
          !payload ||
          typeof payload !== 'object' ||
          Array.isArray(payload) ||
          Object.keys(payload).some((key) => !fields.includes(key as (typeof fields)[number])) ||
          fields.some(
            (field) =>
              typeof (payload as Record<string, unknown>)[field] !== 'string' ||
              ((payload as Record<string, string>)[field] as string).trim().length === 0,
          )
        ) {
          sendJson(response, 400, { error: 'publication_request_invalid' });
          return;
        }

        const result = await publicationWorkflow.publish({
          organizationId,
          actorId: identity.userId,
          ...(payload as Omit<PublishAssetRequest, 'organizationId' | 'actorId'>),
        });
        response.setHeader('Cache-Control', 'private, no-store');
        if (result.status === 'version_conflict') {
          sendJson(response, 409, {
            error: 'asset_version_conflict',
            existing: {
              id: result.existing.id,
              assetId: result.existing.assetId,
              version: result.existing.version,
              artifactIntegrity: result.existing.artifactIntegrity,
              publishedAt: result.existing.publishedAt,
            },
          });
          return;
        }

        const publication = result.publication;
        sendJson(response, result.status === 'created' ? 201 : 200, {
          status: result.status,
          publication: {
            id: publication.id,
            organizationId: publication.organizationId,
            assetId: publication.assetId,
            version: publication.version,
            publisher: publication.publisher,
            artifactIntegrity: publication.artifactIntegrity,
            artifactSize: publication.artifactSize,
            publishedAt: publication.publishedAt,
            source: {
              repositoryId: publication.source.repositoryId,
              owner: publication.source.owner,
              name: publication.source.name,
              url: publication.source.url,
              requestedRef: publication.source.requestedRef,
              commitSha: publication.source.commitSha,
            },
          },
        });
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
          const status =
            error.code === 'account_connection_not_found' ||
            error.code === 'repository_not_found' ||
            error.code === 'repository_file_not_found'
              ? 404
              : error.code === 'account_connection_inactive' ||
                  error.code === 'installation_suspended'
                ? 409
                : error.code === 'manifest_path_invalid' ||
                    error.code === 'repository_ref_not_found' ||
                    error.code === 'repository_file_invalid' ||
                    error.code === 'payload_invalid'
                  ? 400
                  : error.code === 'payload_too_large'
                    ? 413
                    : 503;
          sendJson(response, status, {
            error:
              status === 503 ? 'publication_service_unavailable' : 'publication_source_invalid',
          });
          return;
        }
        sendJson(response, 503, { error: 'publication_service_unavailable' });
      }
      return;
    }

    const callbackMatch = url?.match(/^\/github\/installation\/callback(?:\?.*)?$/);
    if (callbackMatch && request.method === 'GET') {
      response.setHeader('Cache-Control', 'private, no-store');
      response.setHeader('Referrer-Policy', 'no-referrer');
      const callbackUrl = new URL(url!, 'http://registry-api.local');
      const state = callbackUrl.searchParams.get('state') ?? '';
      const installationId = Number(callbackUrl.searchParams.get('installation_id'));
      const setupAction = callbackUrl.searchParams.get('setup_action');
      if (!installationStateService || !githubAccountService?.connectInstallation) {
        sendJson(response, 503, { error: 'github_installation_flow_unavailable' });
        return;
      }
      try {
        // Validate untrusted callback parameters before consuming the one-time
        // capability. A malformed callback must not invalidate a legitimate
        // in-flight installation attempt.
        if (
          !Number.isSafeInteger(installationId) ||
          installationId <= 0 ||
          (setupAction !== 'install' && setupAction !== 'update')
        ) {
          sendJson(response, 400, { error: 'github_installation_callback_invalid' });
          return;
        }
        const pending = await installationStateService.consume(state);
        if (!pending) {
          sendJson(response, 400, { error: 'github_installation_state_invalid_or_expired' });
          return;
        }
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId: pending.organizationId, userId: pending.userId },
          ['github.account.connect'],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        const connection = await githubAccountService.connectInstallation(
          pending.organizationId,
          installationId,
        );
        response.setHeader('Cache-Control', 'private, no-store');
        sendJson(response, 200, {
          connected: true,
          connection: {
            id: connection.id,
            organizationId: connection.organizationId,
            accountLogin: connection.accountLogin,
            accountType: connection.accountType,
            status: connection.status,
            connectedAt: connection.connectedAt,
          },
        });
      } catch (error) {
        if (error instanceof GitHubIntegrationError) {
          const status =
            error.code === 'installation_suspended'
              ? 409
              : error.code === 'installation_not_found'
                ? 404
                : error.code === 'account_mismatch'
                  ? 409
                  : 503;
          sendJson(response, status, { error: 'github_installation_connection_failed' });
          return;
        }
        sendJson(response, 503, { error: 'github_installation_connection_failed' });
      }
      return;
    }

    const startMatch = url?.match(/^\/v1\/organizations\/([^/?]+)\/github\/installation(?:\?.*)?$/);
    if (startMatch && request.method === 'POST') {
      const authorization = request.headers.authorization;
      const bearer =
        typeof authorization === 'string'
          ? authorization.match(/^Bearer\s+(.+)$/i)?.[1]
          : undefined;
      if (!bearer) {
        sendJson(response, 401, { error: 'authentication_required' });
        return;
      }
      if (!installationStateService || !githubAccountService?.connectInstallation) {
        sendJson(response, 503, { error: 'github_installation_flow_unavailable' });
        return;
      }
      try {
        const identity = await resolveSessionVerifier()(bearer);
        const organizationId = decodeURIComponent(startMatch[1]!);
        const decisions = await resolveMembershipService().authorizeMany(
          { organizationId, userId: identity.userId },
          ['github.account.connect'],
        );
        if (!decisions[0]?.allowed) {
          sendJson(response, 403, { error: 'organization_access_denied' });
          return;
        }
        const appSlug = env.GITHUB_APP_SLUG?.trim();
        if (!appSlug) {
          sendJson(response, 503, { error: 'github_installation_flow_unavailable' });
          return;
        }
        const state = await installationStateService.create({
          organizationId,
          userId: identity.userId,
        });
        response.setHeader('Cache-Control', 'private, no-store');
        sendJson(response, 200, { installationUrl: buildGitHubAppInstallationUrl(appSlug, state) });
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
        sendJson(response, 503, { error: 'github_installation_flow_unavailable' });
      }
      return;
    }

    const githubMatch = url?.match(
      /^\/v1\/organizations\/([^/?]+)\/github\/(connection|repositories)(?:\?.*)?$/,
    );
    if (githubMatch && (request.method === 'GET' || request.method === 'DELETE')) {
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
              ...(connection.disconnectedAt ? { disconnectedAt: connection.disconnectedAt } : {}),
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
