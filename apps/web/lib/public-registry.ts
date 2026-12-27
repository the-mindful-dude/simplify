import 'server-only';

export type PublicAssetCategory =
  'ui' | 'blocks' | 'logic' | 'integrations' | 'recipes' | 'templates';

export interface PublicAssetTarget {
  readonly language: string;
  readonly framework?: string;
  readonly runtime?: 'browser' | 'server' | 'node' | 'edge';
  readonly platform?: string;
}

export interface PublicAssetSummary {
  readonly id: string;
  readonly category: PublicAssetCategory;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  readonly publisher: string;
  readonly status: string;
  readonly targets: readonly PublicAssetTarget[];
  readonly license: string;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
}

export interface PublicAssetPage {
  readonly assets: readonly PublicAssetSummary[];
  readonly nextCursor: string | null;
}

export interface PublicAssetDetail {
  readonly assetId: string;
  readonly publisher: string;
  readonly latestVersion: string;
  readonly manifestPath: string;
  readonly manifest: Readonly<Record<string, unknown>>;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
}

export class PublicRegistryError extends Error {
  constructor(
    message: string,
    readonly code: 'unavailable' | 'not_found' | 'invalid_response',
  ) {
    super(message);
    this.name = 'PublicRegistryError';
  }
}

function registryApiUrl(path: string): URL {
  const configured = process.env.REGISTRY_API_URL?.trim() || 'http://127.0.0.1:3002';
  try {
    return new URL(path, configured.endsWith('/') ? configured : `${configured}/`);
  } catch {
    throw new PublicRegistryError('The public registry API URL is invalid.', 'unavailable');
  }
}

async function readResponse<T>(url: URL): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      cache: 'no-store',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new PublicRegistryError('The public registry is temporarily unavailable.', 'unavailable');
  }

  if (response.status === 404) {
    throw new PublicRegistryError('This public asset could not be found.', 'not_found');
  }
  if (!response.ok) {
    throw new PublicRegistryError('The public registry is temporarily unavailable.', 'unavailable');
  }
  try {
    return (await response.json()) as T;
  } catch {
    throw new PublicRegistryError(
      'The public registry returned an invalid response.',
      'invalid_response',
    );
  }
}

export async function getPublicCatalog(
  options: {
    readonly query?: string;
    readonly category?: PublicAssetCategory;
    readonly publisher?: string;
    readonly cursor?: string;
  } = {},
): Promise<PublicAssetPage> {
  const url = registryApiUrl('/v1/public/assets');
  if (options.query) url.searchParams.set('q', options.query);
  if (options.category) url.searchParams.set('category', options.category);
  if (options.publisher) url.searchParams.set('publisher', options.publisher);
  if (options.cursor) url.searchParams.set('cursor', options.cursor);
  url.searchParams.set('limit', '24');

  const payload = await readResponse<{ assets?: unknown; nextCursor?: unknown }>(url);
  if (
    !Array.isArray(payload.assets) ||
    (payload.nextCursor !== null && typeof payload.nextCursor !== 'string')
  ) {
    throw new PublicRegistryError(
      'The public registry returned an invalid catalog page.',
      'invalid_response',
    );
  }
  return {
    assets: payload.assets as PublicAssetSummary[],
    nextCursor: payload.nextCursor as string | null,
  };
}

export async function getPublicAsset(
  publisher: string,
  assetId: string,
): Promise<PublicAssetDetail> {
  const url = registryApiUrl(
    `/v1/public/assets/${encodeURIComponent(publisher)}/${encodeURIComponent(assetId)}`,
  );
  const payload = await readResponse<{ asset?: unknown }>(url);
  if (!payload.asset || typeof payload.asset !== 'object' || Array.isArray(payload.asset)) {
    throw new PublicRegistryError(
      'The public registry returned an invalid asset.',
      'invalid_response',
    );
  }
  return payload.asset as PublicAssetDetail;
}
