import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createDatabase } from '../src/client.js';
import { createPostgresGitHubInstallationStateStore } from '../src/github-installation-state-store.js';
import { organizations } from '../src/schema.js';
const databaseUrl = process.env.DATABASE_URL;
describe.skipIf(!databaseUrl)('PostgreSQL GitHub installation state persistence', () => {
  let database: ReturnType<typeof createDatabase> | undefined;
  beforeAll(() => {
    if (databaseUrl) database = createDatabase(databaseUrl);
  });
  afterAll(async () => {
    await database?.client.end({ timeout: 5 });
  });
  it('consumes a state atomically exactly once and rejects expired state', async () => {
    if (!database) throw new Error('DATABASE_URL is required for this integration test.');
    const organizationId = randomUUID();
    await database.db.insert(organizations).values({
      id: organizationId,
      slug: `install-state-${organizationId.slice(0, 8)}`,
      name: 'Installation state test',
      createdByUserId: randomUUID(),
    });
    try {
      const store = createPostgresGitHubInstallationStateStore(database.db);
      const validHash = randomUUID().replace(/-/g, ''),
        expiredHash = randomUUID().replace(/-/g, '');
      const now = new Date();
      await store.create({
        stateHash: validHash,
        organizationId,
        userId: 'user_1',
        expiresAt: new Date(now.getTime() + 60_000).toISOString(),
      });
      await store.create({
        stateHash: expiredHash,
        organizationId,
        userId: 'user_2',
        expiresAt: new Date(now.getTime() - 60_000).toISOString(),
      });
      const results = await Promise.all([
        store.consume(validHash, now.toISOString()),
        store.consume(validHash, now.toISOString()),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      await expect(store.consume(expiredHash, now.toISOString())).resolves.toBeUndefined();
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, organizationId));
    }
  });
});
