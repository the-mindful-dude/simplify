import { createHash, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';

import { createDatabase } from '../src/client.js';
import { createPostgresPublicationStore } from '../src/publication-store.js';
import {
  assetPublicationFiles,
  assetPublications,
  assetVisibility,
  assetVisibilityEvents,
  organizations,
} from '../src/schema.js';

const databaseUrl = process.env.DATABASE_URL;
const digest = (content: string) =>
  `sha256-${createHash('sha256').update(Buffer.from(content, 'utf8')).digest('base64')}`;

describe.skipIf(!databaseUrl)('PostgreSQL immutable asset publications', () => {
  let database: ReturnType<typeof createDatabase> | undefined;

  beforeAll(() => {
    if (databaseUrl) database = createDatabase(databaseUrl);
  });

  afterAll(async () => {
    await database?.client.end({ timeout: 5 });
  });

  it('persists an immutable artifact, returns idempotent retries and rejects version replacement', async () => {
    if (!database) throw new Error('DATABASE_URL is required for publication integration tests.');

    const organizationId = randomUUID();
    await database.db.insert(organizations).values({
      id: organizationId,
      slug: `publication-${organizationId.slice(0, 8)}`,
      name: 'Publication integration',
      createdByUserId: 'publication-test-user',
    });

    try {
      const store = createPostgresPublicationStore(database.db);
      const fileContent = 'export const button = true;\n';
      const readmeContent = '# Button\n';
      const candidate = {
        id: randomUUID(),
        organizationId,
        assetId: 'components/button',
        version: '1.0.0',
        publisher: 'acme',
        actorUserId: 'publisher-user',
        source: {
          accountConnectionId: 'connection-snapshot',
          repositoryId: '987654',
          owner: 'acme',
          name: 'assets',
          url: 'https://github.com/acme/assets',
          requestedRef: 'v1.0.0',
          commitSha: 'a'.repeat(40),
        },
        manifestPath: 'assets/button/asset.json',
        manifest: {
          schemaVersion: 1,
          id: 'components/button',
          category: 'ui',
          name: 'Button',
          description: 'An accessible button primitive.',
          version: '1.0.0',
          publisher: 'acme',
          status: 'community',
          license: 'MIT',
          targets: [{ language: 'typescript', framework: 'react' }],
        },
        files: [
          {
            path: 'assets/button/src/index.ts',
            content: fileContent,
            integrity: digest(fileContent),
            size: Buffer.byteLength(fileContent),
          },
          {
            path: 'assets/button/README.md',
            content: readmeContent,
            integrity: digest(readmeContent),
            size: Buffer.byteLength(readmeContent),
          },
        ],
        publishedAt: '2026-12-24T12:00:00.000Z',
      } as const;

      const concurrentAttempts = await Promise.all([
        store.publish(candidate),
        store.publish({ ...candidate, id: randomUUID() }),
      ]);
      expect(concurrentAttempts.map((attempt) => attempt.status).sort()).toEqual([
        'already_published',
        'created',
      ]);
      const created =
        concurrentAttempts[0]?.status === 'created' ? concurrentAttempts[0] : concurrentAttempts[1];
      if (!created || created.status !== 'created') {
        throw new Error('Expected exactly one concurrent publication to create the version.');
      }
      expect(created.publication).toMatchObject({
        organizationId,
        assetId: 'components/button',
        version: '1.0.0',
        source: { commitSha: 'a'.repeat(40), repositoryId: '987654' },
        files: [
          { path: 'assets/button/src/index.ts', content: fileContent },
          { path: 'assets/button/README.md', content: readmeContent },
        ],
      });
      expect(created.publication.artifactIntegrity).toMatch(/^sha256-/);
      expect(created.publication.artifactSize).toBeGreaterThan(0);

      const retry = await store.publish({ ...candidate, id: randomUUID() });
      expect(retry.status).toBe('already_published');
      if (retry.status !== 'already_published') throw new Error('Expected an idempotent retry.');
      expect(retry.publication.id).toBe(created.publication.id);
      expect(retry.publication.artifactIntegrity).toBe(created.publication.artifactIntegrity);

      const publisherRace = await Promise.allSettled([
        store.publish({
          ...candidate,
          id: randomUUID(),
          assetId: 'components/race',
          version: '1.0.0',
          publisher: 'acme',
          manifest: { ...candidate.manifest, id: 'components/race', version: '1.0.0' },
          source: { ...candidate.source, commitSha: 'c'.repeat(40) },
        }),
        store.publish({
          ...candidate,
          id: randomUUID(),
          assetId: 'components/race',
          version: '2.0.0',
          publisher: 'other',
          manifest: {
            ...candidate.manifest,
            id: 'components/race',
            version: '2.0.0',
            publisher: 'other',
          },
          source: { ...candidate.source, commitSha: 'd'.repeat(40) },
        }),
      ]);
      expect(publisherRace.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(publisherRace.filter((result) => result.status === 'rejected')).toHaveLength(1);

      const changedContent = 'export const button = false;\n';
      const conflicting = await store.publish({
        ...candidate,
        id: randomUUID(),
        files: [
          {
            path: 'assets/button/src/index.ts',
            content: changedContent,
            integrity: digest(changedContent),
            size: Buffer.byteLength(changedContent),
          },
          candidate.files[1],
        ],
      });
      expect(conflicting.status).toBe('version_conflict');
      if (conflicting.status !== 'version_conflict') {
        throw new Error('Expected an immutable version conflict.');
      }
      expect(conflicting.existing.id).toBe(created.publication.id);

      await expect(
        database.db
          .update(assetPublications)
          .set({ publisher: 'attacker' })
          .where(eq(assetPublications.id, created.publication.id)),
      ).rejects.toThrow();

      await expect(
        database.db
          .update(assetPublicationFiles)
          .set({ content: 'tampered' })
          .where(eq(assetPublicationFiles.publicationId, created.publication.id)),
      ).rejects.toThrow();

      const loaded = await store.getVersion(organizationId, 'components/button', '1.0.0');
      expect(loaded?.artifactIntegrity).toBe(created.publication.artifactIntegrity);
      expect(loaded?.publisher).toBe('acme');
      expect(loaded?.files.map((file) => file.content)).toEqual([fileContent, readmeContent]);

      await store.publish({
        ...candidate,
        id: 'publication_history_a',
        version: '1.1.0',
        manifest: { ...candidate.manifest, version: '1.1.0' },
        source: { ...candidate.source, commitSha: 'c'.repeat(40) },
        publishedAt: '2026-12-24T13:00:00.000Z',
      });
      await store.publish({
        ...candidate,
        id: 'publication_history_b',
        version: '1.2.0',
        manifest: { ...candidate.manifest, version: '1.2.0' },
        source: { ...candidate.source, commitSha: 'd'.repeat(40) },
        publishedAt: '2026-12-24T13:00:00.000Z',
      });

      const firstPage = await store.listVersions(organizationId, 'components/button', {
        limit: 2,
      });
      expect(firstPage.items.map((item) => item.version)).toEqual(['1.2.0', '1.1.0']);
      expect(firstPage.nextCursor).toEqual({
        publishedAt: '2026-12-24T13:00:00.000Z',
        id: firstPage.items[1]?.id,
      });
      if (!firstPage.nextCursor) throw new Error('Expected a continuation cursor.');
      const secondPage = await store.listVersions(organizationId, 'components/button', {
        limit: 2,
        cursor: firstPage.nextCursor,
      });
      expect(secondPage.items.map((item) => item.version)).toEqual(['1.0.0']);
      expect(secondPage.nextCursor).toBeUndefined();

      expect(await store.getPublicVersion('acme', 'components/button', '1.2.0')).toBeUndefined();
      const publicPolicy = await store.setVisibility({
        organizationId,
        assetId: 'components/button',
        publisher: 'acme',
        visibility: 'public',
        actorUserId: 'organization-owner',
      });
      expect(publicPolicy).toMatchObject({
        organizationId,
        assetId: 'components/button',
        publisher: 'acme',
        visibility: 'public',
        changedByUserId: 'organization-owner',
      });
      const repeatedPublicPolicy = await store.setVisibility({
        organizationId,
        assetId: 'components/button',
        publisher: 'acme',
        visibility: 'public',
        actorUserId: 'another-admin',
      });
      expect(repeatedPublicPolicy?.changedByUserId).toBe('organization-owner');
      const publicVersion = await store.getPublicVersion('acme', 'components/button', '1.2.0');
      expect(publicVersion?.files.map((file) => file.content)).toEqual([
        fileContent,
        readmeContent,
      ]);
      const publicAsset = await store.getPublicAsset('acme', 'components/button');
      expect(publicAsset?.version).toBe('1.2.0');
      expect(publicAsset?.manifestPath).toBe('assets/button/asset.json');

      const menuContent = 'export function Menu() { return null; }\\n';
      const menuPublication = await store.publish({
        ...candidate,
        id: 'publication_menu_1',
        assetId: 'blocks/menu',
        version: '1.0.0',
        manifestPath: 'assets/menu/asset.json',
        manifest: {
          ...candidate.manifest,
          id: 'blocks/menu',
          category: 'blocks',
          name: 'Menu',
          description: 'A composable navigation menu block.',
          version: '1.0.0',
        },
        source: { ...candidate.source, commitSha: 'f'.repeat(40) },
        files: [
          {
            path: 'assets/menu/src/index.ts',
            content: menuContent,
            integrity: digest(menuContent),
            size: Buffer.byteLength(menuContent),
          },
        ],
        publishedAt: '2026-12-24T14:00:00.000Z',
      });
      expect(menuPublication.status).toBe('created');
      await store.setVisibility({
        organizationId,
        assetId: 'blocks/menu',
        publisher: 'acme',
        visibility: 'public',
        actorUserId: 'organization-owner',
      });

      const catalogFirstPage = await store.listPublicAssets({ limit: 1 });
      expect(catalogFirstPage.items).toMatchObject([
        {
          id: 'blocks/menu',
          category: 'blocks',
          name: 'Menu',
          publisher: 'acme',
          license: 'MIT',
          targets: [{ language: 'typescript', framework: 'react' }],
        },
      ]);
      const catalogCursor = catalogFirstPage.nextCursor;
      if (!catalogCursor) throw new Error('Expected a public catalog continuation cursor.');
      const catalogSecondPage = await store.listPublicAssets({
        limit: 1,
        cursor: catalogCursor,
      });
      expect(catalogSecondPage.items.map((item) => item.id)).toEqual(['components/button']);
      expect(catalogSecondPage.nextCursor).toBeUndefined();

      const filteredCatalog = await store.listPublicAssets({
        query: 'button',
        category: 'ui',
        publisher: 'acme',
      });
      expect(filteredCatalog.items.map((item) => item.id)).toEqual(['components/button']);
      const emptyCatalog = await store.listPublicAssets({
        query: 'does-not-exist',
        limit: 10,
      });
      expect(emptyCatalog.items).toEqual([]);
      expect(emptyCatalog.nextCursor).toBeUndefined();

      const publicHistory = await store.listPublicVersions('acme', 'components/button', {
        limit: 2,
      });
      expect(publicHistory.items.map((item) => item.version)).toEqual(['1.2.0', '1.1.0']);
      expect(publicHistory.nextCursor).toBeDefined();

      const otherOrganizationId = randomUUID();
      await database.db.insert(organizations).values({
        id: otherOrganizationId,
        slug: `publication-public-collision-${otherOrganizationId.slice(0, 8)}`,
        name: 'Public identity collision',
        createdByUserId: 'publication-test-user',
      });
      try {
        await store.publish({
          ...candidate,
          id: randomUUID(),
          organizationId: otherOrganizationId,
          version: '1.0.0',
          manifest: { ...candidate.manifest, version: '1.0.0' },
          source: { ...candidate.source, commitSha: 'e'.repeat(40) },
        });
        await expect(
          store.setVisibility({
            organizationId: otherOrganizationId,
            assetId: 'components/button',
            publisher: 'acme',
            visibility: 'public',
            actorUserId: 'other-owner',
          }),
        ).rejects.toThrow();
      } finally {
        await database.db.delete(organizations).where(eq(organizations.id, otherOrganizationId));
      }

      const privatePolicy = await store.setVisibility({
        organizationId,
        assetId: 'components/button',
        publisher: 'acme',
        visibility: 'private',
        actorUserId: 'organization-owner',
      });
      expect(privatePolicy?.visibility).toBe('private');
      expect(await store.getPublicVersion('acme', 'components/button', '1.2.0')).toBeUndefined();
      const visibilityRows = await database.db
        .select()
        .from(assetVisibility)
        .where(eq(assetVisibility.organizationId, organizationId));
      expect(visibilityRows).toHaveLength(3);
      expect(visibilityRows.find((row) => row.assetId === 'components/button')?.visibility).toBe(
        'private',
      );
      expect(visibilityRows.find((row) => row.assetId === 'components/race')?.visibility).toBe(
        'private',
      );
      expect(visibilityRows.find((row) => row.assetId === 'blocks/menu')?.visibility).toBe(
        'public',
      );
      const visibilityEvents = await database.db
        .select()
        .from(assetVisibilityEvents)
        .where(eq(assetVisibilityEvents.organizationId, organizationId));
      expect(visibilityEvents).toHaveLength(3);
      const visibilityTransitions = visibilityEvents.map((event) => [
        event.previousVisibility,
        event.visibility,
      ]);
      expect(
        visibilityTransitions.filter(
          ([previous, current]) => previous === 'private' && current === 'public',
        ),
      ).toHaveLength(2);
      expect(visibilityTransitions).toContainEqual(['public', 'private']);

      await expect(
        database.db
          .update(assetVisibilityEvents)
          .set({ visibility: 'public' })
          .where(eq(assetVisibilityEvents.organizationId, organizationId)),
      ).rejects.toThrow();
      await expect(
        database.db
          .delete(assetVisibilityEvents)
          .where(eq(assetVisibilityEvents.organizationId, organizationId)),
      ).rejects.toThrow();
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, organizationId));
    }
  });

  it('rejects invalid source integrity and unsafe paths before inserting a publication', async () => {
    if (!database) throw new Error('DATABASE_URL is required for publication integration tests.');

    const organizationId = randomUUID();
    await database.db.insert(organizations).values({
      id: organizationId,
      slug: `publication-invalid-${organizationId.slice(0, 8)}`,
      name: 'Invalid publication integration',
      createdByUserId: 'publication-test-user',
    });

    try {
      const store = createPostgresPublicationStore(database.db);
      const content = 'export const value = 1;\n';
      const candidate = {
        organizationId,
        assetId: 'logic/example',
        version: '1.0.0',
        publisher: 'acme',
        actorUserId: 'publisher-user',
        source: {
          accountConnectionId: 'connection-snapshot',
          repositoryId: '987654',
          owner: 'acme',
          name: 'assets',
          url: 'https://github.com/acme/assets',
          requestedRef: 'main',
          commitSha: 'b'.repeat(40),
        },
        manifestPath: 'assets/example/asset.json',
        manifest: {
          schemaVersion: 1,
          id: 'logic/example',
          version: '1.0.0',
          publisher: 'acme',
        },
        files: [
          {
            path: '../outside.ts',
            content,
            integrity: digest(content),
            size: Buffer.byteLength(content),
          },
        ],
      } as const;

      await expect(store.publish(candidate)).rejects.toThrow(/unsafe/i);
      await expect(
        store.publish({
          ...candidate,
          files: [
            {
              ...candidate.files[0],
              path: 'assets/example/index.ts',
              integrity: 'sha256-invalid',
            },
          ],
        }),
      ).rejects.toThrow(/integrity/i);

      const rows = await database.db
        .select()
        .from(assetPublications)
        .where(eq(assetPublications.organizationId, organizationId));
      expect(rows).toHaveLength(0);
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, organizationId));
    }
  });
});
