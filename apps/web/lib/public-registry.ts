import { createHash } from 'node:crypto';

import { parsePublicAssetSummary } from './public-catalog-validation';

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

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    if (encoded === undefined) throw new Error('Value is not JSON serializable.');
    return encoded;
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(',')}}`;
}

function sha256(value: string | Buffer): string {
  return `sha256-${createHash('sha256').update(value).digest('base64')}`;
}

export interface PublicAssetVersionFile {
  readonly path: string;
  readonly content: string;
  readonly integrity: string;
  readonly size: number;
}

export interface PublicAssetVersion {
  readonly assetId: string;
  readonly version: string;
  readonly publisher: string;
  readonly manifestPath: string;
  readonly manifest: Readonly<Record<string, unknown>>;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
  readonly files: readonly PublicAssetVersionFile[];
}

export class PublicRegistryError extends Error {
  constructor(
    message: string,
    readonly code: 'not_configured' | 'unavailable' | 'not_found' | 'invalid_response',
  ) {
    super(message);
    this.name = 'PublicRegistryError';
  }
}

function registryApiUrl(path: string): URL {
  const configuredValue = process.env.REGISTRY_API_URL?.trim();
  if (!configuredValue && process.env.NODE_ENV === 'production') {
    throw new PublicRegistryError(
      'REGISTRY_API_URL must be configured for the production web application.',
      'not_configured',
    );
  }
  const configured = configuredValue || 'http://127.0.0.1:3002';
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
  const assets = payload.assets.map(parsePublicAssetSummary);
  if (assets.some((asset) => asset === null)) {
    throw new PublicRegistryError(
      'The public registry returned an invalid asset record.',
      'invalid_response',
    );
  }
  return {
    assets: assets as PublicAssetSummary[],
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

export async function getPublicVersion(
  publisher: string,
  assetId: string,
  version: string,
): Promise<PublicAssetVersion> {
  const url = registryApiUrl(
    `/v1/public/assets/${encodeURIComponent(publisher)}/${encodeURIComponent(assetId)}/versions/${encodeURIComponent(version)}`,
  );
  const payload = await readResponse<{ publication?: unknown }>(url);
  const publication = payload.publication;
  if (!publication || typeof publication !== 'object' || Array.isArray(publication)) {
    throw new PublicRegistryError(
      'The public registry returned an invalid published version.',
      'invalid_response',
    );
  }

  const value = publication as Record<string, unknown>;
  if (
    value.assetId !== assetId ||
    value.publisher !== publisher ||
    value.version !== version ||
    typeof value.manifestPath !== 'string' ||
    !value.manifestPath ||
    value.manifestPath.length > 512 ||
    value.manifestPath.startsWith('/') ||
    value.manifestPath.includes('\\') ||
    value.manifestPath.split('/').some((part) => !part || part === '.' || part === '..') ||
    !value.manifestPath.endsWith('.json') ||
    typeof value.manifest !== 'object' ||
    value.manifest === null ||
    Array.isArray(value.manifest) ||
    typeof value.artifactIntegrity !== 'string' ||
    !/^sha256-[A-Za-z0-9+/]{43}=$/.test(value.artifactIntegrity) ||
    !Number.isSafeInteger(value.artifactSize) ||
    (value.artifactSize as number) < 0 ||
    typeof value.publishedAt !== 'string' ||
    Number.isNaN(Date.parse(value.publishedAt)) ||
    new Date(value.publishedAt).toISOString() !== value.publishedAt ||
    !Array.isArray(value.files) ||
    value.files.length === 0 ||
    value.files.length > 500
  ) {
    throw new PublicRegistryError(
      'The public registry returned an invalid published version.',
      'invalid_response',
    );
  }

  const files: PublicAssetVersionFile[] = [];
  const seenPaths = new Set<string>();
  let totalBytes = 0;
  for (const candidate of value.files) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new PublicRegistryError(
        'The public registry returned an invalid published file.',
        'invalid_response',
      );
    }
    const file = candidate as Record<string, unknown>;
    if (
      typeof file.path !== 'string' ||
      !file.path ||
      file.path.length > 512 ||
      file.path.startsWith('/') ||
      file.path.includes('\\') ||
      file.path.split('/').some((part) => !part || part === '.' || part === '..') ||
      typeof file.content !== 'string' ||
      typeof file.integrity !== 'string' ||
      !/^sha256-[A-Za-z0-9+/]{43}=$/.test(file.integrity) ||
      !Number.isSafeInteger(file.size) ||
      (file.size as number) < 0 ||
      seenPaths.has(file.path)
    ) {
      throw new PublicRegistryError(
        'The public registry returned an invalid published file.',
        'invalid_response',
      );
    }
    const size = new TextEncoder().encode(file.content).byteLength;
    if (
      size !== file.size ||
      size > 2 * 1024 * 1024 ||
      sha256(Buffer.from(file.content, 'utf8')) !== file.integrity
    ) {
      throw new PublicRegistryError(
        'A published file failed its size validation.',
        'invalid_response',
      );
    }
    totalBytes += size;
    if (totalBytes > 10 * 1024 * 1024 || value.files.length > 500) {
      throw new PublicRegistryError(
        'The published artifact exceeds the supported response limits.',
        'invalid_response',
      );
    }
    seenPaths.add(file.path);
    files.push({
      path: file.path,
      content: file.content,
      integrity: file.integrity,
      size: size,
    });
  }

  const manifest = value.manifest as Readonly<Record<string, unknown>>;
  const manifestBytes = Buffer.byteLength(canonicalJson(manifest), 'utf8');
  const expectedArtifactSize = manifestBytes + totalBytes;
  const expectedArtifactIntegrity = sha256(
    canonicalJson({
      manifestPath: value.manifestPath,
      manifest,
      files: [...files]
        .sort((left, right) => left.path.localeCompare(right.path))
        .map(({ path, integrity, size }) => ({ path, integrity, size })),
    }),
  );
  if (
    expectedArtifactSize !== value.artifactSize ||
    expectedArtifactIntegrity !== value.artifactIntegrity
  ) {
    throw new PublicRegistryError(
      'The published artifact failed aggregate integrity verification.',
      'invalid_response',
    );
  }

  return {
    assetId,
    publisher,
    version,
    manifestPath: value.manifestPath,
    manifest,
    artifactIntegrity: value.artifactIntegrity,
    artifactSize: value.artifactSize as number,
    publishedAt: value.publishedAt,
    files,
  };
}

export interface PublicAssetVersionSummary {
  readonly assetId: string;
  readonly publisher: string;
  readonly version: string;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
}

export async function getPublicVersions(
  publisher: string,
  assetId: string,
): Promise<readonly PublicAssetVersionSummary[]> {
  const url = registryApiUrl(
    `/v1/public/assets/${encodeURIComponent(publisher)}/${encodeURIComponent(assetId)}/versions`,
  );
  url.searchParams.set('limit', '50');
  const payload = await readResponse<{ versions?: unknown; nextCursor?: unknown }>(url);
  if (!Array.isArray(payload.versions)) {
    throw new PublicRegistryError(
      'The public registry returned an invalid version history.',
      'invalid_response',
    );
  }

  const versions: PublicAssetVersionSummary[] = [];
  const seen = new Set<string>();
  for (const candidate of payload.versions) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new PublicRegistryError(
        'The public registry returned an invalid version history.',
        'invalid_response',
      );
    }
    const item = candidate as Record<string, unknown>;
    if (
      item.assetId !== assetId ||
      item.publisher !== publisher ||
      typeof item.version !== 'string' ||
      !item.version ||
      seen.has(item.version) ||
      typeof item.artifactIntegrity !== 'string' ||
      !/^sha256-[A-Za-z0-9+/]{43}=$/.test(item.artifactIntegrity) ||
      !Number.isSafeInteger(item.artifactSize) ||
      (item.artifactSize as number) < 0 ||
      typeof item.publishedAt !== 'string' ||
      Number.isNaN(Date.parse(item.publishedAt))
    ) {
      throw new PublicRegistryError(
        'The public registry returned an invalid version history.',
        'invalid_response',
      );
    }
    seen.add(item.version);
    versions.push({
      assetId,
      publisher,
      version: item.version,
      artifactIntegrity: item.artifactIntegrity,
      artifactSize: item.artifactSize as number,
      publishedAt: item.publishedAt,
    });
  }
  return versions;
}
