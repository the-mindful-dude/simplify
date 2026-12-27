import { createHash, randomUUID } from 'node:crypto';
import { and, asc, desc, eq, ilike, lt, or, sql } from 'drizzle-orm';

import type { Database } from './client.js';
import {
  assetPublicationFiles,
  assetPublications,
  assetVisibility,
  assetVisibilityEvents,
} from './schema.js';

const MAX_FILES = 500;
const MAX_FILE_BYTES = 2_000_000;
const MAX_ARTIFACT_BYTES = 10_000_000;
const SHA_PATTERN = /^[0-9a-f]{40,64}$/i;

export interface PublicationSourceProvenance {
  readonly accountConnectionId: string;
  readonly repositoryId: string;
  readonly owner: string;
  readonly name: string;
  readonly url: string;
  readonly requestedRef: string;
  readonly commitSha: string;
}

export interface PublicationFileCandidate {
  readonly path: string;
  readonly content: string;
  readonly integrity: string;
  readonly size: number;
}

export interface AssetPublicationCandidate {
  readonly id?: string;
  readonly organizationId: string;
  readonly assetId: string;
  readonly version: string;
  readonly publisher: string;
  readonly actorUserId: string;
  readonly source: PublicationSourceProvenance;
  readonly manifestPath: string;
  readonly manifest: Readonly<Record<string, unknown>>;
  readonly files: readonly PublicationFileCandidate[];
  readonly publishedAt?: string;
}

export interface StoredPublicationFile {
  readonly path: string;
  readonly content: string;
  readonly integrity: string;
  readonly size: number;
}

export type PublicAssetDetail = Pick<
  StoredAssetPublication,
  | 'assetId'
  | 'version'
  | 'publisher'
  | 'manifestPath'
  | 'manifest'
  | 'artifactIntegrity'
  | 'artifactSize'
  | 'publishedAt'
>;

export interface StoredAssetPublication {
  readonly id: string;
  readonly organizationId: string;
  readonly assetId: string;
  readonly version: string;
  readonly publisher: string;
  readonly actorUserId: string;
  readonly source: PublicationSourceProvenance;
  readonly manifestPath: string;
  readonly manifest: Readonly<Record<string, unknown>>;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
  readonly files: readonly StoredPublicationFile[];
}

export type PublishAssetVersionResult =
  | { readonly status: 'created'; readonly publication: StoredAssetPublication }
  | { readonly status: 'already_published'; readonly publication: StoredAssetPublication }
  | { readonly status: 'version_conflict'; readonly existing: StoredAssetPublication };

export interface PublicationVersionCursor {
  readonly publishedAt: string;
  readonly id: string;
}

export interface PublicationVersionSummary {
  readonly id: string;
  readonly organizationId: string;
  readonly assetId: string;
  readonly version: string;
  readonly publisher: string;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
  readonly source: {
    readonly repositoryId: string;
    readonly owner: string;
    readonly name: string;
    readonly commitSha: string;
  };
}

export interface PublicationVersionPage {
  readonly items: readonly PublicationVersionSummary[];
  readonly nextCursor?: PublicationVersionCursor;
}

export type PublicAssetCategory =
  'ui' | 'blocks' | 'logic' | 'integrations' | 'recipes' | 'templates';

export type PublicAssetStatus =
  'official' | 'community' | 'verified' | 'deprecated' | 'compromised';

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
  readonly status: PublicAssetStatus;
  readonly targets: readonly PublicAssetTarget[];
  readonly license: string;
  readonly artifactIntegrity: string;
  readonly artifactSize: number;
  readonly publishedAt: string;
}

export interface PublicAssetQuery {
  readonly query?: string;
  readonly category?: PublicAssetCategory;
  readonly publisher?: string;
  readonly limit?: number;
  readonly cursor?: PublicationVersionCursor;
}

export interface PublicAssetPage {
  readonly items: readonly PublicAssetSummary[];
  readonly nextCursor?: PublicationVersionCursor;
}

export type AssetVisibilityValue = 'private' | 'public';

export interface AssetVisibility {
  readonly organizationId: string;
  readonly assetId: string;
  readonly publisher: string;
  readonly visibility: AssetVisibilityValue;
  readonly changedByUserId: string;
  readonly updatedAt: string;
}

export interface PublicationStore {
  publish(candidate: AssetPublicationCandidate): Promise<PublishAssetVersionResult>;
  getVersion(
    organizationId: string,
    assetId: string,
    version: string,
  ): Promise<StoredAssetPublication | undefined>;
  listVersions(
    organizationId: string,
    assetId: string,
    options?: {
      readonly limit?: number;
      readonly cursor?: PublicationVersionCursor;
    },
  ): Promise<PublicationVersionPage>;
  setVisibility(input: {
    readonly organizationId: string;
    readonly assetId: string;
    readonly publisher: string;
    readonly visibility: AssetVisibilityValue;
    readonly actorUserId: string;
  }): Promise<AssetVisibility | undefined>;
  getPublicAsset(publisher: string, assetId: string): Promise<PublicAssetDetail | undefined>;
  listPublicAssets(options?: PublicAssetQuery): Promise<PublicAssetPage>;
  getPublicVersion(
    publisher: string,
    assetId: string,
    version: string,
  ): Promise<StoredAssetPublication | undefined>;
  listPublicVersions(
    publisher: string,
    assetId: string,
    options?: {
      readonly limit?: number;
      readonly cursor?: PublicationVersionCursor;
    },
  ): Promise<PublicationVersionPage>;
}

function requireText(value: string, field: string, maxLength = 2048): string {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > maxLength) {
    throw new Error(`Invalid publication field: ${field}.`);
  }
  return value.trim();
}

function assertSafeRelativePath(path: string, field: string): void {
  if (
    path.length === 0 ||
    path.length > 512 ||
    path.startsWith('/') ||
    path.includes('\\') ||
    /^[A-Za-z]:/.test(path) ||
    path.split('/').some((part) => part.length === 0 || part === '.' || part === '..') ||
    Array.from(path).some(
      (character) => character.charCodeAt(0) < 0x20 || character.charCodeAt(0) === 0x7f,
    )
  ) {
    throw new Error(`Unsafe ${field} path.`);
  }
}

function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    const encoded = JSON.stringify(value);
    if (encoded === undefined) throw new Error('Publication metadata must be JSON serializable.');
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

function normalizeCandidate(candidate: AssetPublicationCandidate) {
  const organizationId = requireText(candidate.organizationId, 'organizationId');
  const assetId = requireText(candidate.assetId, 'assetId', 256);
  const version = requireText(candidate.version, 'version', 128);
  const publisher = requireText(candidate.publisher, 'publisher', 256);
  const actorUserId = requireText(candidate.actorUserId, 'actorUserId', 256);
  const source = {
    accountConnectionId: requireText(candidate.source.accountConnectionId, 'accountConnectionId'),
    repositoryId: requireText(candidate.source.repositoryId, 'repositoryId', 128),
    owner: requireText(candidate.source.owner, 'repository owner', 256),
    name: requireText(candidate.source.name, 'repository name', 256),
    url: requireText(candidate.source.url, 'repository URL', 2048),
    requestedRef: requireText(candidate.source.requestedRef, 'requested ref', 255),
    commitSha: requireText(candidate.source.commitSha, 'commit SHA', 64).toLowerCase(),
  };
  if (!SHA_PATTERN.test(source.commitSha)) {
    throw new Error('A publication must retain a full immutable Git commit SHA.');
  }

  const manifestPath = requireText(candidate.manifestPath, 'manifestPath', 512);
  assertSafeRelativePath(manifestPath, 'manifest');
  if (!manifestPath.endsWith('.json'))
    throw new Error('The asset manifest path must end in .json.');

  const manifest = JSON.parse(JSON.stringify(candidate.manifest)) as Record<string, unknown>;
  if (
    !manifest ||
    Array.isArray(manifest) ||
    typeof manifest !== 'object' ||
    manifest.id !== assetId ||
    manifest.version !== version ||
    manifest.publisher !== publisher
  ) {
    throw new Error('Publication identity and publisher must match the validated asset manifest.');
  }

  if (
    !Array.isArray(candidate.files) ||
    candidate.files.length === 0 ||
    candidate.files.length > MAX_FILES
  ) {
    throw new Error(`A publication must contain 1 to ${MAX_FILES} source files.`);
  }

  const seen = new Set<string>();
  let sourceBytes = 0;
  const files = candidate.files.map((file) => {
    const path = requireText(file.path, 'file path', 512);
    assertSafeRelativePath(path, 'source file');
    if (seen.has(path)) throw new Error(`Duplicate publication source path: ${path}.`);
    seen.add(path);
    if (typeof file.content !== 'string')
      throw new Error(`Source file ${path} must be UTF-8 text.`);
    const bytes = Buffer.from(file.content, 'utf8');
    if (bytes.byteLength > MAX_FILE_BYTES) {
      throw new Error(`Source file ${path} exceeds the 2 MB per-file limit.`);
    }
    const integrity = sha256(bytes);
    if (file.integrity !== integrity || file.size !== bytes.byteLength) {
      throw new Error(`Source file integrity metadata does not match its content: ${path}.`);
    }
    sourceBytes += bytes.byteLength;
    return { path, content: file.content, integrity, size: bytes.byteLength };
  });

  const manifestBytes = Buffer.byteLength(canonicalJson(manifest), 'utf8');
  const artifactSize = manifestBytes + sourceBytes;
  if (artifactSize > MAX_ARTIFACT_BYTES) {
    throw new Error('The immutable publication artifact exceeds the 10 MB storage limit.');
  }

  const artifactIntegrity = sha256(
    canonicalJson({
      manifestPath,
      manifest,
      files: [...files]
        .sort((left, right) => left.path.localeCompare(right.path))
        .map(({ path, integrity, size }) => ({ path, integrity, size })),
    }),
  );

  const publishedAt = candidate.publishedAt ? new Date(candidate.publishedAt) : new Date();
  if (Number.isNaN(publishedAt.getTime())) throw new Error('Invalid publication timestamp.');

  return {
    id: candidate.id ? requireText(candidate.id, 'publication id', 128) : randomUUID(),
    organizationId,
    assetId,
    version,
    publisher,
    actorUserId,
    source,
    manifestPath,
    manifest,
    files,
    artifactIntegrity,
    artifactSize,
    publishedAt,
  };
}

function toStoredPublication(
  row: typeof assetPublications.$inferSelect,
  fileRows: readonly (typeof assetPublicationFiles.$inferSelect)[],
): StoredAssetPublication {
  const files = [...fileRows]
    .sort((left, right) => left.position - right.position)
    .map((file) => {
      const size = Buffer.byteLength(file.content, 'utf8');
      if (size !== file.size || sha256(Buffer.from(file.content, 'utf8')) !== file.integrity) {
        throw new Error(`Stored publication artifact failed integrity verification: ${file.path}.`);
      }
      return {
        path: file.path,
        content: file.content,
        integrity: file.integrity,
        size: file.size,
      };
    });

  const sourceBytes = files.reduce((total, file) => total + file.size, 0);
  const expectedSize = Buffer.byteLength(canonicalJson(row.manifest), 'utf8') + sourceBytes;
  const expectedIntegrity = sha256(
    canonicalJson({
      manifestPath: row.manifestPath,
      manifest: row.manifest,
      files: [...files]
        .sort((left, right) => left.path.localeCompare(right.path))
        .map(({ path, integrity, size }) => ({ path, integrity, size })),
    }),
  );
  if (expectedSize !== row.artifactSize || expectedIntegrity !== row.artifactIntegrity) {
    throw new Error('Stored publication artifact failed aggregate integrity verification.');
  }

  return {
    id: row.id,
    organizationId: row.organizationId,
    assetId: row.assetId,
    version: row.version,
    publisher: row.publisher,
    actorUserId: row.actorUserId,
    source: {
      accountConnectionId: row.accountConnectionId,
      repositoryId: row.repositoryId,
      owner: row.repositoryOwner,
      name: row.repositoryName,
      url: row.repositoryUrl,
      requestedRef: row.requestedRef,
      commitSha: row.commitSha,
    },
    manifestPath: row.manifestPath,
    manifest: row.manifest,
    artifactIntegrity: row.artifactIntegrity,
    artifactSize: row.artifactSize,
    publishedAt: row.publishedAt.toISOString(),
    files,
  };
}

export function createPostgresPublicationStore(database: Database): PublicationStore {
  async function loadVersion(
    executor: Pick<Database, 'select'>,
    organizationId: string,
    assetId: string,
    version: string,
  ): Promise<StoredAssetPublication | undefined> {
    const [row] = await executor
      .select()
      .from(assetPublications)
      .where(
        and(
          eq(assetPublications.organizationId, organizationId),
          eq(assetPublications.assetId, assetId),
          eq(assetPublications.version, version),
        ),
      )
      .limit(1);
    if (!row) return undefined;
    const fileRows = await executor
      .select()
      .from(assetPublicationFiles)
      .where(eq(assetPublicationFiles.publicationId, row.id))
      .orderBy(asc(assetPublicationFiles.position));
    return toStoredPublication(row, fileRows);
  }

  return {
    setVisibility: async (input) => {
      const organizationId = requireText(input.organizationId, 'organizationId');
      const assetId = requireText(input.assetId, 'assetId', 256);
      const publisher = requireText(input.publisher, 'publisher', 256);
      const actorUserId = requireText(input.actorUserId, 'actorUserId', 256);
      if (input.visibility !== 'private' && input.visibility !== 'public') {
        throw new Error('Asset visibility must be private or public.');
      }

      return database.transaction(async (tx) => {
        const [publication] = await tx
          .select({ id: assetPublications.id })
          .from(assetPublications)
          .where(
            and(
              eq(assetPublications.organizationId, organizationId),
              eq(assetPublications.assetId, assetId),
              eq(assetPublications.publisher, publisher),
            ),
          )
          .limit(1);
        if (!publication) return undefined;

        let [current] = await tx
          .select()
          .from(assetVisibility)
          .where(
            and(
              eq(assetVisibility.organizationId, organizationId),
              eq(assetVisibility.assetId, assetId),
            ),
          )
          .limit(1)
          .for('update');

        if (!current) {
          const [inserted] = await tx
            .insert(assetVisibility)
            .values({
              organizationId,
              assetId,
              publisher,
              visibility: 'private',
              changedByUserId: actorUserId,
            })
            .onConflictDoNothing()
            .returning();
          current = inserted;
          if (!current) {
            [current] = await tx
              .select()
              .from(assetVisibility)
              .where(
                and(
                  eq(assetVisibility.organizationId, organizationId),
                  eq(assetVisibility.assetId, assetId),
                ),
              )
              .limit(1)
              .for('update');
          }
        }
        if (!current || current.publisher !== publisher) return undefined;

        if (current.visibility !== input.visibility) {
          const now = new Date();
          await tx
            .update(assetVisibility)
            .set({
              visibility: input.visibility,
              changedByUserId: actorUserId,
              updatedAt: now,
            })
            .where(
              and(
                eq(assetVisibility.organizationId, organizationId),
                eq(assetVisibility.assetId, assetId),
              ),
            );
          await tx.insert(assetVisibilityEvents).values({
            id: randomUUID(),
            organizationId,
            assetId,
            publisher,
            previousVisibility: current.visibility,
            visibility: input.visibility,
            actorUserId,
            changedAt: now,
          });
          return {
            organizationId,
            assetId,
            publisher,
            visibility: input.visibility,
            changedByUserId: actorUserId,
            updatedAt: now.toISOString(),
          };
        }

        return {
          organizationId,
          assetId,
          publisher,
          visibility: current.visibility as AssetVisibilityValue,
          changedByUserId: current.changedByUserId,
          updatedAt: current.updatedAt.toISOString(),
        };
      });
    },
    listPublicAssets: async (options = {}) => {
      const limit = options.limit ?? 24;
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        throw new Error('Public catalog page size must be between 1 and 50.');
      }

      const query = options.query?.trim();
      if (query && query.length > 100) {
        throw new Error('Public catalog search terms must be at most 100 characters.');
      }
      const publisher = options.publisher
        ? requireText(options.publisher, 'publisher', 256)
        : undefined;
      const latestPublicAssets = database
        .selectDistinctOn([assetPublications.organizationId, assetPublications.assetId], {
          id: assetPublications.id,
          assetId: assetPublications.assetId,
          publisher: assetPublications.publisher,
          version: assetPublications.version,
          category: sql<string>`${assetPublications.manifest}->>'category'`.as('category'),
          name: sql<string>`${assetPublications.manifest}->>'name'`.as('name'),
          description: sql<string>`${assetPublications.manifest}->>'description'`.as('description'),
          status: sql<string>`${assetPublications.manifest}->>'status'`.as('status'),
          license: sql<string>`${assetPublications.manifest}->>'license'`.as('license'),
          targets: sql<unknown>`${assetPublications.manifest}->'targets'`.as('targets'),
          artifactIntegrity: assetPublications.artifactIntegrity,
          artifactSize: assetPublications.artifactSize,
          publishedAt: assetPublications.publishedAt,
        })
        .from(assetPublications)
        .innerJoin(
          assetVisibility,
          and(
            eq(assetVisibility.organizationId, assetPublications.organizationId),
            eq(assetVisibility.assetId, assetPublications.assetId),
          ),
        )
        .where(eq(assetVisibility.visibility, 'public'))
        .orderBy(
          assetPublications.organizationId,
          assetPublications.assetId,
          desc(assetPublications.publishedAt),
          desc(assetPublications.id),
        )
        .as('latest_public_assets');

      const conditions = [];
      if (options.category) conditions.push(eq(latestPublicAssets.category, options.category));
      if (publisher) conditions.push(eq(latestPublicAssets.publisher, publisher));
      if (query) {
        const escapedQuery = query.replace(
          /[\\%_]/g,
          (character) => String.fromCharCode(92) + character,
        );
        const pattern = `%${escapedQuery}%`;
        conditions.push(
          or(
            ilike(latestPublicAssets.assetId, pattern),
            ilike(latestPublicAssets.name, pattern),
            ilike(latestPublicAssets.description, pattern),
            ilike(latestPublicAssets.publisher, pattern),
          )!,
        );
      }
      if (options.cursor) {
        const cursorDate = new Date(options.cursor.publishedAt);
        const cursorId = requireText(options.cursor.id, 'public catalog cursor ID', 128);
        if (
          Number.isNaN(cursorDate.getTime()) ||
          cursorDate.toISOString() !== options.cursor.publishedAt
        ) {
          throw new Error('Invalid public catalog cursor timestamp.');
        }
        conditions.push(
          or(
            lt(latestPublicAssets.publishedAt, cursorDate),
            and(
              eq(latestPublicAssets.publishedAt, cursorDate),
              lt(latestPublicAssets.id, cursorId),
            ),
          )!,
        );
      }

      const rows = await database
        .select()
        .from(latestPublicAssets)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(latestPublicAssets.publishedAt), desc(latestPublicAssets.id))
        .limit(limit + 1);

      const hasMore = rows.length > limit;
      const visibleRows = rows.slice(0, limit);
      const items: PublicAssetSummary[] = [];
      for (const row of visibleRows) {
        const category = row.category;
        const status = row.status;
        if (
          !['ui', 'blocks', 'logic', 'integrations', 'recipes', 'templates'].includes(category) ||
          !['official', 'community', 'verified', 'deprecated', 'compromised'].includes(status) ||
          typeof row.name !== 'string' ||
          typeof row.description !== 'string' ||
          typeof row.license !== 'string'
        ) {
          throw new Error('A public publication contains an invalid catalog manifest projection.');
        }
        const targets = Array.isArray(row.targets)
          ? row.targets.flatMap((target): PublicAssetTarget[] => {
              if (!target || typeof target !== 'object' || Array.isArray(target)) return [];
              const value = target as Record<string, unknown>;
              if (typeof value.language !== 'string' || value.language.length === 0) return [];
              const runtime =
                value.runtime === 'browser' ||
                value.runtime === 'server' ||
                value.runtime === 'node' ||
                value.runtime === 'edge'
                  ? value.runtime
                  : undefined;
              return [
                {
                  language: value.language,
                  ...(typeof value.framework === 'string' ? { framework: value.framework } : {}),
                  ...(runtime ? { runtime } : {}),
                  ...(typeof value.platform === 'string' ? { platform: value.platform } : {}),
                },
              ];
            })
          : [];
        items.push({
          id: row.assetId,
          category: category as PublicAssetCategory,
          name: row.name,
          description: row.description,
          version: row.version,
          publisher: row.publisher,
          status: status as PublicAssetStatus,
          targets,
          license: row.license,
          artifactIntegrity: row.artifactIntegrity,
          artifactSize: row.artifactSize,
          publishedAt: row.publishedAt.toISOString(),
        });
      }

      const last = visibleRows.at(-1);
      return {
        items,
        ...(hasMore && last
          ? { nextCursor: { publishedAt: last.publishedAt.toISOString(), id: last.id } }
          : {}),
      };
    },
    getPublicAsset: async (publisher, assetId) => {
      const normalizedPublisher = requireText(publisher, 'publisher', 256);
      const normalizedAssetId = requireText(assetId, 'assetId', 256);
      const [latest] = await database
        .select({
          assetId: assetPublications.assetId,
          version: assetPublications.version,
          publisher: assetPublications.publisher,
          manifestPath: assetPublications.manifestPath,
          manifest: assetPublications.manifest,
          artifactIntegrity: assetPublications.artifactIntegrity,
          artifactSize: assetPublications.artifactSize,
          publishedAt: assetPublications.publishedAt,
        })
        .from(assetPublications)
        .innerJoin(
          assetVisibility,
          and(
            eq(assetVisibility.organizationId, assetPublications.organizationId),
            eq(assetVisibility.assetId, assetPublications.assetId),
          ),
        )
        .where(
          and(
            eq(assetVisibility.visibility, 'public'),
            eq(assetVisibility.publisher, normalizedPublisher),
            eq(assetPublications.publisher, normalizedPublisher),
            eq(assetPublications.assetId, normalizedAssetId),
          ),
        )
        .orderBy(desc(assetPublications.publishedAt), desc(assetPublications.id))
        .limit(1);
      if (!latest) return undefined;
      return { ...latest, publishedAt: latest.publishedAt.toISOString() };
    },
    getPublicVersion: async (publisher, assetId, version) => {
      const normalizedPublisher = requireText(publisher, 'publisher', 256);
      const normalizedAssetId = requireText(assetId, 'assetId', 256);
      const normalizedVersion = requireText(version, 'version', 128);
      const rows = await database
        .select({ organizationId: assetPublications.organizationId })
        .from(assetPublications)
        .innerJoin(
          assetVisibility,
          and(
            eq(assetVisibility.organizationId, assetPublications.organizationId),
            eq(assetVisibility.assetId, assetPublications.assetId),
          ),
        )
        .where(
          and(
            eq(assetVisibility.visibility, 'public'),
            eq(assetVisibility.publisher, normalizedPublisher),
            eq(assetPublications.publisher, normalizedPublisher),
            eq(assetPublications.assetId, normalizedAssetId),
            eq(assetPublications.version, normalizedVersion),
          ),
        )
        .limit(2);
      if (rows.length !== 1) return undefined;
      return loadVersion(database, rows[0]!.organizationId, normalizedAssetId, normalizedVersion);
    },
    listPublicVersions: async (publisher, assetId, options = {}) => {
      const limit = options.limit ?? 20;
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        throw new Error('Publication history page size must be between 1 and 50.');
      }
      const normalizedPublisher = requireText(publisher, 'publisher', 256);
      const normalizedAssetId = requireText(assetId, 'assetId', 256);
      const conditions = [
        eq(assetVisibility.visibility, 'public'),
        eq(assetVisibility.publisher, normalizedPublisher),
        eq(assetPublications.publisher, normalizedPublisher),
        eq(assetPublications.assetId, normalizedAssetId),
      ];
      if (options.cursor) {
        const cursorDate = new Date(options.cursor.publishedAt);
        const cursorId = requireText(options.cursor.id, 'publication cursor ID', 128);
        if (
          Number.isNaN(cursorDate.getTime()) ||
          cursorDate.toISOString() !== options.cursor.publishedAt
        ) {
          throw new Error('Invalid publication history cursor timestamp.');
        }
        conditions.push(
          or(
            lt(assetPublications.publishedAt, cursorDate),
            and(eq(assetPublications.publishedAt, cursorDate), lt(assetPublications.id, cursorId)),
          )!,
        );
      }

      const rows = await database
        .select({
          id: assetPublications.id,
          organizationId: assetPublications.organizationId,
          assetId: assetPublications.assetId,
          version: assetPublications.version,
          publisher: assetPublications.publisher,
          artifactIntegrity: assetPublications.artifactIntegrity,
          artifactSize: assetPublications.artifactSize,
          publishedAt: assetPublications.publishedAt,
          repositoryId: assetPublications.repositoryId,
          repositoryOwner: assetPublications.repositoryOwner,
          repositoryName: assetPublications.repositoryName,
          commitSha: assetPublications.commitSha,
        })
        .from(assetPublications)
        .innerJoin(
          assetVisibility,
          and(
            eq(assetVisibility.organizationId, assetPublications.organizationId),
            eq(assetVisibility.assetId, assetPublications.assetId),
          ),
        )
        .where(and(...conditions))
        .orderBy(desc(assetPublications.publishedAt), desc(assetPublications.id))
        .limit(limit + 1);
      const hasMore = rows.length > limit;
      const visibleRows = rows.slice(0, limit);
      const last = visibleRows.at(-1);
      return {
        items: visibleRows.map((row) => ({
          id: row.id,
          organizationId: row.organizationId,
          assetId: row.assetId,
          version: row.version,
          publisher: row.publisher,
          artifactIntegrity: row.artifactIntegrity,
          artifactSize: row.artifactSize,
          publishedAt: row.publishedAt.toISOString(),
          source: {
            repositoryId: row.repositoryId,
            owner: row.repositoryOwner,
            name: row.repositoryName,
            commitSha: row.commitSha,
          },
        })),
        ...(hasMore && last
          ? { nextCursor: { publishedAt: last.publishedAt.toISOString(), id: last.id } }
          : {}),
      };
    },
    publish: async (candidate) => {
      const value = normalizeCandidate(candidate);
      return database.transaction(async (tx) => {
        const [existingVisibility] = await tx
          .select({ publisher: assetVisibility.publisher })
          .from(assetVisibility)
          .where(
            and(
              eq(assetVisibility.organizationId, value.organizationId),
              eq(assetVisibility.assetId, value.assetId),
            ),
          )
          .limit(1);
        if (existingVisibility && existingVisibility.publisher !== value.publisher) {
          throw new Error('An asset cannot change its publisher namespace between versions.');
        }

        const inserted = await tx
          .insert(assetPublications)
          .values({
            id: value.id,
            organizationId: value.organizationId,
            assetId: value.assetId,
            version: value.version,
            publisher: value.publisher,
            actorUserId: value.actorUserId,
            accountConnectionId: value.source.accountConnectionId,
            repositoryId: value.source.repositoryId,
            repositoryOwner: value.source.owner,
            repositoryName: value.source.name,
            repositoryUrl: value.source.url,
            requestedRef: value.source.requestedRef,
            commitSha: value.source.commitSha,
            manifestPath: value.manifestPath,
            manifest: value.manifest,
            artifactIntegrity: value.artifactIntegrity,
            artifactSize: value.artifactSize,
            publishedAt: value.publishedAt,
          })
          .onConflictDoNothing({
            target: [
              assetPublications.organizationId,
              assetPublications.assetId,
              assetPublications.version,
            ],
          })
          .returning({ id: assetPublications.id });

        if (inserted.length === 0) {
          const existing = await loadVersion(
            tx,
            value.organizationId,
            value.assetId,
            value.version,
          );
          if (!existing) throw new Error('Publication version conflict could not be resolved.');
          if (
            existing.artifactIntegrity === value.artifactIntegrity &&
            existing.source.commitSha === value.source.commitSha &&
            existing.source.repositoryId === value.source.repositoryId
          ) {
            return { status: 'already_published', publication: existing } as const;
          }
          return { status: 'version_conflict', existing } as const;
        }

        await tx
          .insert(assetVisibility)
          .values({
            organizationId: value.organizationId,
            assetId: value.assetId,
            publisher: value.publisher,
            visibility: 'private',
            changedByUserId: value.actorUserId,
          })
          .onConflictDoNothing();

        const [assetIdentity] = await tx
          .select({ publisher: assetVisibility.publisher })
          .from(assetVisibility)
          .where(
            and(
              eq(assetVisibility.organizationId, value.organizationId),
              eq(assetVisibility.assetId, value.assetId),
            ),
          )
          .limit(1)
          .for('update');
        if (!assetIdentity || assetIdentity.publisher !== value.publisher) {
          throw new Error('An asset cannot change its publisher namespace between versions.');
        }

        await tx.insert(assetPublicationFiles).values(
          value.files.map((file, position) => ({
            id: randomUUID(),
            publicationId: value.id,
            path: file.path,
            content: file.content,
            integrity: file.integrity,
            size: file.size,
            position,
          })),
        );

        const publication = await loadVersion(
          tx as unknown as Database,
          value.organizationId,
          value.assetId,
          value.version,
        );
        if (!publication) throw new Error('The publication was not visible after insertion.');
        return { status: 'created', publication } as const;
      });
    },
    getVersion: (organizationId, assetId, version) =>
      loadVersion(database, organizationId, assetId, version),
    listVersions: async (organizationId, assetId, options = {}) => {
      const limit = options.limit ?? 20;
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        throw new Error('Publication history page size must be between 1 and 50.');
      }
      const conditions = [
        eq(assetPublications.organizationId, requireText(organizationId, 'organizationId')),
        eq(assetPublications.assetId, requireText(assetId, 'assetId', 256)),
      ];
      if (options.cursor) {
        const cursorDate = new Date(options.cursor.publishedAt);
        const cursorId = requireText(options.cursor.id, 'publication cursor ID', 128);
        if (
          Number.isNaN(cursorDate.getTime()) ||
          cursorDate.toISOString() !== options.cursor.publishedAt
        ) {
          throw new Error('Invalid publication history cursor timestamp.');
        }
        conditions.push(
          or(
            lt(assetPublications.publishedAt, cursorDate),
            and(eq(assetPublications.publishedAt, cursorDate), lt(assetPublications.id, cursorId)),
          )!,
        );
      }

      const rows = await database
        .select({
          id: assetPublications.id,
          organizationId: assetPublications.organizationId,
          assetId: assetPublications.assetId,
          version: assetPublications.version,
          publisher: assetPublications.publisher,
          artifactIntegrity: assetPublications.artifactIntegrity,
          artifactSize: assetPublications.artifactSize,
          publishedAt: assetPublications.publishedAt,
          repositoryId: assetPublications.repositoryId,
          repositoryOwner: assetPublications.repositoryOwner,
          repositoryName: assetPublications.repositoryName,
          commitSha: assetPublications.commitSha,
        })
        .from(assetPublications)
        .where(and(...conditions))
        .orderBy(desc(assetPublications.publishedAt), desc(assetPublications.id))
        .limit(limit + 1);
      const hasMore = rows.length > limit;
      const visibleRows = rows.slice(0, limit);
      const last = visibleRows.at(-1);
      return {
        items: visibleRows.map((row) => ({
          id: row.id,
          organizationId: row.organizationId,
          assetId: row.assetId,
          version: row.version,
          publisher: row.publisher,
          artifactIntegrity: row.artifactIntegrity,
          artifactSize: row.artifactSize,
          publishedAt: row.publishedAt.toISOString(),
          source: {
            repositoryId: row.repositoryId,
            owner: row.repositoryOwner,
            name: row.repositoryName,
            commitSha: row.commitSha,
          },
        })),
        ...(hasMore && last
          ? { nextCursor: { publishedAt: last.publishedAt.toISOString(), id: last.id } }
          : {}),
      };
    },
  };
}
