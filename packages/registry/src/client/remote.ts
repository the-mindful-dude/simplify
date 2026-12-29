import { createHash } from 'node:crypto';
import type {
  AssetManifest,
  AssetCategory,
  AssetStatus,
  RegistryAssetSummary,
} from '@simplify-dev/schemas';
import { validateAssetManifest } from '../validation.js';
import {
  RegistryClient,
  RegistryClientError,
  type RegistryAssetPage,
  type RegistryClientOptions,
} from './index.js';

const MAX_RESPONSE_BYTES = 12 * 1024 * 1024;
const MAX_ARTIFACT_BYTES = 10 * 1024 * 1024;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_FILES = 500;
const MAX_CACHED_PUBLICATIONS = 24;
const REQUEST_TIMEOUT_MS = 15_000;

interface PublicAssetResponse {
  readonly asset?: {
    readonly assetId: string;
    readonly publisher: string;
    readonly latestVersion: string;
    readonly manifest: unknown;
  };
}

interface PublicVersionResponse {
  readonly publication?: {
    readonly assetId: string;
    readonly publisher: string;
    readonly version: string;
    readonly artifactIntegrity: string;
    readonly artifactSize: number;
    readonly manifestPath: string;
    readonly manifest: unknown;
    readonly files: readonly {
      readonly path: string;
      readonly content: string;
      readonly integrity: string;
      readonly size: number;
    }[];
  };
}

interface PublicCatalogResponse {
  readonly assets?: readonly RegistryAssetSummary[];
  readonly nextCursor?: string | null;
}

interface PublicVersionListResponse {
  readonly versions?: readonly {
    readonly assetId: string;
    readonly publisher: string;
    readonly version: string;
  }[];
  readonly nextCursor?: string | null;
}

interface ParsedAssetReference {
  readonly publisher?: string;
  readonly assetId: string;
}

function parseAssetReference(value: string): ParsedAssetReference {
  const qualified = /^@([^/]+)\/(.+)$/.exec(value);
  const assetId = qualified?.[2] ?? value;
  if (!/^(ui|blocks|logic|integrations|recipes|templates)\/[a-z0-9][a-z0-9-]*$/.test(assetId)) {
    throw new RegistryClientError(
      `Invalid asset reference "${value}". Use @publisher/category/name.`,
      'INVALID_ASSET_REFERENCE',
    );
  }
  if (
    qualified &&
    (!/^[a-z0-9](?:[a-z0-9.-]{0,254}[a-z0-9])?$/.test(qualified[1]!) ||
      qualified[1]!.includes('..'))
  ) {
    throw new RegistryClientError(
      'Invalid publisher in asset reference.',
      'INVALID_ASSET_REFERENCE',
    );
  }
  return { ...(qualified ? { publisher: qualified[1]! } : {}), assetId };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

type PublishedFile = NonNullable<PublicVersionResponse['publication']>['files'][number];

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    if (encoded === undefined) {
      throw new RegistryClientError(
        'Publication metadata is not JSON serializable.',
        'REGISTRY_INVALID_RESPONSE',
      );
    }
    return encoded;
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
    .join(',')}}`;
}

function verifyArtifactIntegrity(
  publication: NonNullable<PublicVersionResponse['publication']>,
): void {
  if (publication.files.length === 0 || publication.files.length > MAX_FILES) {
    throw new RegistryClientError(
      'Published artifact contains an invalid number of files.',
      'REGISTRY_INVALID_RESPONSE',
    );
  }
  if (publication.artifactSize > MAX_ARTIFACT_BYTES) {
    throw new RegistryClientError(
      'Published artifact exceeds the 10 MiB storage limit.',
      'ARTIFACT_SIZE_MISMATCH',
    );
  }
  const files = [...publication.files]
    .sort((left, right) => left.path.localeCompare(right.path))
    .map(({ path, integrity, size }) => ({ path, integrity, size }));
  const sourceBytes = publication.files.reduce((total, file) => total + file.size, 0);
  const expectedSize = Buffer.byteLength(canonicalJson(publication.manifest), 'utf8') + sourceBytes;
  if (expectedSize !== publication.artifactSize) {
    throw new RegistryClientError(
      'Published artifact size does not match its manifest and source files.',
      'ARTIFACT_SIZE_MISMATCH',
    );
  }
  const canonicalArtifact = canonicalJson({
    manifestPath: publication.manifestPath,
    manifest: publication.manifest,
    files,
  });
  const expectedIntegrity = `sha256-${createHash('sha256').update(canonicalArtifact).digest('base64')}`;
  if (expectedIntegrity !== publication.artifactIntegrity) {
    throw new RegistryClientError(
      'Published artifact failed aggregate SHA-256 integrity verification.',
      'ARTIFACT_INTEGRITY_FAILED',
    );
  }
}

function verifyFileIntegrity(file: PublishedFile): Uint8Array {
  const content = Buffer.from(file.content, 'utf8');
  const expected = /^sha256-([A-Za-z0-9+/]{43}=)$/.exec(file.integrity);
  if (!expected || createHash('sha256').update(content).digest('base64') !== expected[1]) {
    throw new RegistryClientError(
      `Published file "${file.path}" failed SHA-256 integrity verification.`,
      'ARTIFACT_INTEGRITY_FAILED',
    );
  }
  if (content.byteLength > MAX_FILE_BYTES) {
    throw new RegistryClientError(
      `Published file "${file.path}" exceeds the 2 MiB per-file limit.`,
      'ARTIFACT_SIZE_MISMATCH',
    );
  }
  if (content.byteLength !== file.size) {
    throw new RegistryClientError(
      `Published file "${file.path}" has an invalid declared size.`,
      'ARTIFACT_SIZE_MISMATCH',
    );
  }
  return content;
}

/**
 * HTTP client for the hosted, immutable public registry API. It intentionally
 * has no filesystem fallback: a failed remote request remains a remote error.
 */
export class RemoteRegistryClient extends RegistryClient {
  private readonly baseUrl: URL;
  private readonly token: string | undefined;
  private readonly publications = new Map<
    string,
    Promise<NonNullable<PublicVersionResponse['publication']>>
  >();

  constructor(options: RegistryClientOptions & { readonly token?: string } = {}) {
    super({ registryRoot: process.cwd() });
    const configured = options.registryRoot;
    if (!configured) {
      throw new RegistryClientError(
        'Set registry.url in simplify.config.json or SIMPLIFY_REGISTRY_URL to use the hosted registry.',
        'REGISTRY_URL_REQUIRED',
      );
    }
    let url: URL;
    try {
      url = new URL(configured);
    } catch {
      throw new RegistryClientError(
        'The registry URL must be an absolute HTTP(S) URL.',
        'INVALID_REGISTRY_URL',
      );
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new RegistryClientError(
        'The registry URL must use HTTP or HTTPS.',
        'INVALID_REGISTRY_URL',
      );
    }
    if (url.username || url.password || url.search || url.hash) {
      throw new RegistryClientError(
        'The registry URL must not contain credentials, query parameters or fragments.',
        'INVALID_REGISTRY_URL',
      );
    }
    url.pathname = `${url.pathname.replace(/\/+$/, '')}/`;
    this.baseUrl = url;
    this.token = options.token;
  }

  private async request<T>(path: string): Promise<T> {
    const url = new URL(path.replace(/^\/+/, ''), this.baseUrl);
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        redirect: 'error',
      });
    } catch (error) {
      throw new RegistryClientError(
        'Could not reach the configured Simplify registry.',
        'REGISTRY_UNAVAILABLE',
        error,
      );
    }

    const raw = await response.text();
    if (Buffer.byteLength(raw, 'utf8') > MAX_RESPONSE_BYTES) {
      throw new RegistryClientError(
        'Registry response exceeds the 12 MiB safety limit.',
        'REGISTRY_RESPONSE_TOO_LARGE',
      );
    }
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch (error) {
      throw new RegistryClientError(
        'Registry returned an invalid JSON response.',
        'REGISTRY_INVALID_RESPONSE',
        error,
      );
    }
    if (!response.ok) {
      const code =
        isRecord(payload) && typeof payload.error === 'string'
          ? payload.error
          : 'registry_request_failed';
      throw new RegistryClientError(
        response.status === 404
          ? 'The requested public asset or version was not found.'
          : response.status === 429
            ? 'The registry rate limit was reached. Retry shortly.'
            : response.status >= 500
              ? 'The registry is temporarily unavailable.'
              : `Registry request failed (${response.status}): ${code}.`,
        response.status === 404
          ? 'ASSET_NOT_FOUND'
          : response.status === 429
            ? 'RATE_LIMITED'
            : 'REGISTRY_REQUEST_FAILED',
      );
    }
    return payload as T;
  }

  override async searchAssetsPage(
    options: {
      readonly query?: string;
      readonly category?: AssetCategory;
      readonly publisher?: string;
      readonly limit?: number;
      readonly cursor?: string;
    } = {},
  ): Promise<RegistryAssetPage> {
    if (options.cursor !== undefined && !/^[A-Za-z0-9_-]{1,2048}$/.test(options.cursor)) {
      throw new RegistryClientError(
        'Registry catalog cursor is invalid.',
        'REGISTRY_INVALID_RESPONSE',
      );
    }

    const query = new URLSearchParams();
    if (options.query) query.set('q', options.query);
    if (options.category) query.set('category', options.category);
    if (options.publisher) query.set('publisher', options.publisher);
    query.set('limit', String(options.limit ?? 24));
    if (options.cursor) query.set('cursor', options.cursor);

    const result = await this.request<PublicCatalogResponse>(
      `/v1/public/assets?${query.toString()}`,
    );
    if (
      !Array.isArray(result.assets) ||
      (result.nextCursor !== null &&
        result.nextCursor !== undefined &&
        (typeof result.nextCursor !== 'string' ||
          !/^[A-Za-z0-9_-]{1,2048}$/.test(result.nextCursor)))
    ) {
      throw new RegistryClientError(
        'Registry catalog response contains an invalid page.',
        'REGISTRY_INVALID_RESPONSE',
      );
    }
    return { items: result.assets, nextCursor: result.nextCursor ?? null };
  }

  override async searchAssets(
    options: {
      readonly query?: string;
      readonly category?: AssetCategory;
      readonly publisher?: string;
      readonly limit?: number;
    } = {},
  ): Promise<RegistryAssetSummary[]> {
    const page = await this.searchAssetsPage(options);
    return [...page.items];
  }

  private async findExactPublicAssets(assetId: string): Promise<RegistryAssetSummary[]> {
    const matches: RegistryAssetSummary[] = [];
    const seenCursors = new Set<string>();
    let cursor: string | undefined;

    for (let pageNumber = 0; pageNumber < 100; pageNumber += 1) {
      const page = await this.searchAssetsPage({
        query: assetId,
        limit: 50,
        ...(cursor ? { cursor } : {}),
      });

      const nextCursor = page.nextCursor;
      if (
        nextCursor !== null &&
        (typeof nextCursor !== 'string' ||
          nextCursor.length === 0 ||
          seenCursors.has(nextCursor))
      ) {
        throw new RegistryClientError(
          'Registry returned an invalid or repeated catalog cursor.',
          'REGISTRY_INVALID_RESPONSE',
        );
      }

      for (const asset of page.items) {
        if (asset.id === assetId) {
          matches.push(asset);
          if (matches.length > 1) return matches;
        }
      }

      if (nextCursor === null) return matches;
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    }

    throw new RegistryClientError(
      'Registry catalog lookup exceeded the pagination safety limit.',
      'REGISTRY_RESPONSE_TOO_LARGE',
    );
  }

  private async resolvePublisher(reference: ParsedAssetReference): Promise<string> {
    if (reference.publisher) return reference.publisher;
    const exact = await this.findExactPublicAssets(reference.assetId);
    if (exact.length === 0) {
      throw new RegistryClientError(
        `Asset "${reference.assetId}" was not found in the public registry.`,
        'ASSET_NOT_FOUND',
      );
    }
    if (exact.length > 1) {
      throw new RegistryClientError(
        `Asset ID "${reference.assetId}" is published by multiple publishers. Use @publisher/${reference.assetId}.`,
        'AMBIGUOUS_ASSET_REFERENCE',
      );
    }
    return exact[0]!.publisher;
  }

  private async loadPublication(
    publisher: string,
    assetId: string,
    version: string,
  ): Promise<NonNullable<PublicVersionResponse['publication']>> {
    const key = `${publisher}/${assetId}@${version}`;
    const existing = this.publications.get(key);
    if (existing) return existing;
    const pending = this.request<PublicVersionResponse>(
      `/v1/public/assets/${encodeURIComponent(publisher)}/${encodeURIComponent(assetId)}/versions/${encodeURIComponent(version)}`,
    )
      .then((result) => {
        const publication = result.publication;
        if (
          !publication ||
          publication.publisher !== publisher ||
          publication.assetId !== assetId ||
          publication.version !== version ||
          typeof publication.manifestPath !== 'string' ||
          !Array.isArray(publication.files)
        ) {
          throw new RegistryClientError(
            'Registry returned a publication that does not match the requested identity.',
            'REGISTRY_INVALID_RESPONSE',
          );
        }
        const seenPaths = new Set<string>();
        for (const file of publication.files) {
          if (
            typeof file.path !== 'string' ||
            file.path.length === 0 ||
            file.path.startsWith('/') ||
            file.path.includes('\\') ||
            /^[A-Za-z]:/.test(file.path) ||
            file.path
              .split('/')
              .some(
                (segment: string) => segment.length === 0 || segment === '.' || segment === '..',
              ) ||
            typeof file.content !== 'string' ||
            typeof file.integrity !== 'string' ||
            !Number.isSafeInteger(file.size) ||
            file.size < 0
          ) {
            throw new RegistryClientError(
              'Registry returned an invalid artifact file record.',
              'REGISTRY_INVALID_RESPONSE',
            );
          }
          if (seenPaths.has(file.path)) {
            throw new RegistryClientError(
              'Registry returned duplicate artifact file paths.',
              'REGISTRY_INVALID_RESPONSE',
            );
          }
          seenPaths.add(file.path);
          verifyFileIntegrity(file);
        }
        verifyArtifactIntegrity(publication);
        if (this.publications.size >= MAX_CACHED_PUBLICATIONS) {
          const oldest = this.publications.keys().next().value;
          if (oldest !== undefined) this.publications.delete(oldest);
        }
        return publication;
      })
      .catch((error: unknown) => {
        this.publications.delete(key);
        throw error;
      });
    this.publications.set(key, pending);
    return pending;
  }

  /** Return every published version, newest first, following the registry cursor contract. */
  override async listAssetVersions(assetReference: string): Promise<string[]> {
    const reference = parseAssetReference(assetReference);
    const publisher = await this.resolvePublisher(reference);
    const versions: string[] = [];
    const cursors = new Set<string>();
    let cursor: string | undefined;
    for (let pageNumber = 0; pageNumber < 100; pageNumber += 1) {
      const query = new URLSearchParams({ limit: '50' });
      if (cursor) query.set('cursor', cursor);
      const page = await this.request<PublicVersionListResponse>(
        `/v1/public/assets/${encodeURIComponent(publisher)}/${encodeURIComponent(reference.assetId)}/versions?${query.toString()}`,
      );
      if (!Array.isArray(page.versions)) {
        throw new RegistryClientError(
          'Registry version history response is missing its versions collection.',
          'REGISTRY_INVALID_RESPONSE',
        );
      }
      for (const entry of page.versions) {
        if (
          !entry ||
          entry.assetId !== reference.assetId ||
          entry.publisher !== publisher ||
          typeof entry.version !== 'string' ||
          !/^[0-9]+[.][0-9]+[.][0-9]+(?:-[0-9A-Za-z.-]+)?(?:[+][0-9A-Za-z.-]+)?$/.test(
            entry.version,
          )
        ) {
          throw new RegistryClientError(
            'Registry returned an invalid published version.',
            'REGISTRY_INVALID_RESPONSE',
          );
        }
        versions.push(entry.version);
      }
      const nextCursor = page.nextCursor;
      if (nextCursor === null || nextCursor === undefined) return versions;
      if (typeof nextCursor !== 'string' || nextCursor.length === 0 || cursors.has(nextCursor)) {
        throw new RegistryClientError(
          'Registry returned an invalid or repeated version history cursor.',
          'REGISTRY_INVALID_RESPONSE',
        );
      }
      cursors.add(nextCursor);
      cursor = nextCursor;
    }
    throw new RegistryClientError(
      'Registry version history exceeded the pagination safety limit.',
      'REGISTRY_RESPONSE_TOO_LARGE',
    );
  }

  override async getAsset(assetReference: string, version?: string): Promise<AssetManifest | null> {
    const reference = parseAssetReference(assetReference);
    let publisher: string;
    try {
      publisher = await this.resolvePublisher(reference);
    } catch (error) {
      if (error instanceof RegistryClientError && error.code === 'ASSET_NOT_FOUND') return null;
      throw error;
    }
    if (version) {
      try {
        const publication = await this.loadPublication(publisher, reference.assetId, version);
        const validation = validateAssetManifest(publication.manifest);
        if (!validation.valid || !validation.value) {
          throw new RegistryClientError(
            'Published asset manifest failed schema validation.',
            'REGISTRY_INVALID_MANIFEST',
          );
        }
        if (
          validation.value.id !== reference.assetId ||
          validation.value.publisher !== publisher ||
          validation.value.version !== version
        ) {
          throw new RegistryClientError(
            'Published manifest identity does not match its immutable version reference.',
            'REGISTRY_INVALID_MANIFEST',
          );
        }
        return validation.value;
      } catch (error) {
        if (error instanceof RegistryClientError && error.code === 'ASSET_NOT_FOUND') return null;
        throw error;
      }
    }

    let result: PublicAssetResponse;
    try {
      result = await this.request<PublicAssetResponse>(
        `/v1/public/assets/${encodeURIComponent(publisher)}/${encodeURIComponent(reference.assetId)}`,
      );
    } catch (error) {
      if (error instanceof RegistryClientError && error.code === 'ASSET_NOT_FOUND') return null;
      throw error;
    }
    const asset = result.asset;
    if (
      !asset ||
      asset.publisher !== publisher ||
      asset.assetId !== reference.assetId ||
      !isRecord(asset.manifest)
    ) {
      throw new RegistryClientError(
        'Registry returned an invalid public asset projection.',
        'REGISTRY_INVALID_RESPONSE',
      );
    }
    const validation = validateAssetManifest(asset.manifest);
    if (!validation.valid || !validation.value) {
      throw new RegistryClientError(
        'Published asset manifest failed schema validation.',
        'REGISTRY_INVALID_MANIFEST',
      );
    }
    if (
      validation.value.id !== reference.assetId ||
      validation.value.publisher !== publisher ||
      validation.value.version !== asset.latestVersion
    ) {
      throw new RegistryClientError(
        'Published manifest identity does not match its public asset projection.',
        'REGISTRY_INVALID_MANIFEST',
      );
    }
    return validation.value;
  }

  override async getAssetFile(
    assetReference: string,
    version: string,
    sourcePath: string,
  ): Promise<Uint8Array> {
    const reference = parseAssetReference(assetReference);
    const publisher = await this.resolvePublisher(reference);
    const publication = await this.loadPublication(publisher, reference.assetId, version);
    const file = publication.files.find((candidate) => candidate.path === sourcePath);
    if (!file) {
      throw new RegistryClientError(
        `Published file "${sourcePath}" is not present in ${reference.assetId}@${version}.`,
        'REGISTRY_FILE_NOT_FOUND',
      );
    }
    return verifyFileIntegrity(file);
  }

  override async listAssets(
    category?: AssetCategory,
    status?: AssetStatus,
  ): Promise<RegistryAssetSummary[]> {
    const assets = await this.searchAssets({ ...(category ? { category } : {}), limit: 50 });
    return status ? assets.filter((asset) => asset.status === status) : assets;
  }
}

export function createRegistryClient(
  options: RegistryClientOptions & { readonly token?: string } = {},
): RegistryClient {
  const registryRoot = options.registryRoot ?? process.env.SIMPLIFY_REGISTRY_URL;
  if (registryRoot && /^https?:\/\//i.test(registryRoot)) {
    const token = options.token ?? process.env.SIMPLIFY_REGISTRY_TOKEN;
    return new RemoteRegistryClient({
      registryRoot,
      ...(token ? { token } : {}),
    });
  }
  return new RegistryClient(registryRoot ? { registryRoot } : {});
}
