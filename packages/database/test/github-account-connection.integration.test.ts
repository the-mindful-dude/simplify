import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';

import { createDatabase } from '../src/client.js';
import { createPostgresGitHubAccountConnectionStore } from '../src/github-account-store.js';
import { organizations } from '../src/schema.js';

const databaseUrl = process.env.DATABASE_URL;

describe.skipIf(!databaseUrl)('PostgreSQL GitHub account connection persistence', () => {
  let database: ReturnType<typeof createDatabase> | undefined;

  beforeAll(() => {
    if (databaseUrl) database = createDatabase(databaseUrl);
  });

  afterAll(async () => {
    await database?.client.end({ timeout: 5 });
  });

  it('supports shared installations and commits lifecycle fan-out atomically', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');

    const firstOrganizationId = randomUUID();
    const secondOrganizationId = randomUUID();
    const timestamp = new Date().toISOString();
    await database.db.insert(organizations).values([
      {
        id: firstOrganizationId,
        slug: `github-connection-a-${firstOrganizationId.slice(0, 8)}`,
        name: 'GitHub connection A',
        createdByUserId: randomUUID(),
      },
      {
        id: secondOrganizationId,
        slug: `github-connection-b-${secondOrganizationId.slice(0, 8)}`,
        name: 'GitHub connection B',
        createdByUserId: randomUUID(),
      },
    ]);

    try {
      const store = createPostgresGitHubAccountConnectionStore(database.db);
      const first = {
        id: randomUUID(),
        organizationId: firstOrganizationId,
        githubAccountId: '10001',
        accountType: 'Organization' as const,
        accountLogin: 'simplify-org',
        installationId: 810001,
        status: 'active' as const,
        connectedAt: timestamp,
        updatedAt: timestamp,
      };
      const second = {
        id: randomUUID(),
        organizationId: secondOrganizationId,
        githubAccountId: '10001',
        accountType: 'Organization' as const,
        accountLogin: 'simplify-org',
        installationId: 810001,
        status: 'active' as const,
        connectedAt: timestamp,
        updatedAt: timestamp,
      };

      await store.save(first);
      await store.save(second);
      await expect(store.findByOrganizationId(firstOrganizationId)).resolves.toMatchObject(first);
      await expect(store.findByOrganizationId(secondOrganizationId)).resolves.toMatchObject(second);
      await expect(store.findByInstallationId(810001)).resolves.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ organizationId: firstOrganizationId }),
          expect.objectContaining({ organizationId: secondOrganizationId }),
        ]),
      );

      const suspendedAt = new Date(Date.now() + 1000).toISOString();
      await store.saveMany([
        { ...first, status: 'suspended', updatedAt: suspendedAt },
        { ...second, status: 'suspended', updatedAt: suspendedAt },
      ]);
      await expect(store.findByInstallationId(810001)).resolves.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ organizationId: firstOrganizationId, status: 'suspended' }),
          expect.objectContaining({ organizationId: secondOrganizationId, status: 'suspended' }),
        ]),
      );

      // A database check-constraint failure on the second row must roll back
      // the first row's status update as part of the same lifecycle fan-out.
      await expect(
        store.saveMany([
          { ...first, status: 'revoked', updatedAt: new Date(Date.now() + 2000).toISOString() },
          {
            ...second,
            status: 'invalid' as never,
            updatedAt: new Date(Date.now() + 2000).toISOString(),
          },
        ]),
      ).rejects.toBeDefined();

      await expect(store.findByOrganizationId(firstOrganizationId)).resolves.toMatchObject({
        status: 'suspended',
      });
      await expect(store.findByOrganizationId(secondOrganizationId)).resolves.toMatchObject({
        status: 'suspended',
      });
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, firstOrganizationId));
      await database.db.delete(organizations).where(eq(organizations.id, secondOrganizationId));
    }
  });
});
