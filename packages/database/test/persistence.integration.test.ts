import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';

import { createDatabase } from '../src/client.js';
import { createPostgresOrganizationStore } from '../src/organization-store.js';
import { createPostgresWebhookDeliveryStore } from '../src/webhook-delivery-store.js';
import { organizationAuditEvents, organizationMemberships, organizations } from '../src/schema.js';

const databaseUrl = process.env.DATABASE_URL;

describe.skipIf(!databaseUrl)('PostgreSQL persistence integration', () => {
  let database: ReturnType<typeof createDatabase> | undefined;

  beforeAll(() => {
    if (databaseUrl) database = createDatabase(databaseUrl);
  });

  afterAll(async () => {
    await database?.client.end({ timeout: 5 });
  });

  it('commits organization membership and its audit event in one transaction', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const id = randomUUID();
    const store = createPostgresOrganizationStore(database.db);
    const timestamp = new Date().toISOString();

    await database.db.insert(organizations).values({
      id,
      slug: 'integration-' + id.slice(0, 8),
      name: 'Persistence integration',
      createdByUserId: 'integration-user',
    });

    await store.transaction(async (transaction) => {
      await transaction.saveMembership({
        id: randomUUID(),
        organizationId: id,
        userId: 'integration-user',
        role: 'owner',
        status: 'active',
        createdAt: timestamp,
        updatedAt: timestamp,
        acceptedAt: timestamp,
      });
      await transaction.appendAuditEvent({
        id: randomUUID(),
        organizationId: id,
        actorUserId: 'integration-user',
        subjectUserId: 'integration-user',
        action: 'membership.accepted',
        occurredAt: timestamp,
        metadata: { source: 'integration-test' },
      });
    });

    const memberships = await database.db
      .select()
      .from(organizationMemberships)
      .where(eq(organizationMemberships.organizationId, id));
    const audit = await database.db
      .select()
      .from(organizationAuditEvents)
      .where(eq(organizationAuditEvents.organizationId, id));

    expect(memberships).toHaveLength(1);
    expect(memberships[0]).toMatchObject({ role: 'owner', status: 'active' });
    expect(audit).toHaveLength(1);

    await database.db.delete(organizations).where(eq(organizations.id, id));
  });

  it('atomically claims webhook deliveries and rejects completed duplicates', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const store = createPostgresWebhookDeliveryStore(database.db);
    const deliveryId = 'integration-' + randomUUID();
    const receivedAt = new Date().toISOString();

    const claims = await Promise.all([
      store.claim({ deliveryId, event: 'push', receivedAt, status: 'processing' }),
      store.claim({ deliveryId, event: 'push', receivedAt, status: 'processing' }),
    ]);
    expect(claims.filter(Boolean)).toHaveLength(1);

    await store.record({ deliveryId, event: 'push', receivedAt, status: 'processed' });
    await expect(
      store.claim({
        deliveryId,
        event: 'push',
        receivedAt: new Date(Date.now() + 1000).toISOString(),
        status: 'processing',
      }),
    ).resolves.toBe(false);
  });

  it('reclaims an abandoned processing lease after five minutes', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const store = createPostgresWebhookDeliveryStore(database.db);
    const deliveryId = 'stale-' + randomUUID();
    const staleAt = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    await expect(
      store.claim({ deliveryId, event: 'push', receivedAt: staleAt, status: 'processing' }),
    ).resolves.toBe(true);
    await expect(
      store.claim({
        deliveryId,
        event: 'push',
        receivedAt: new Date().toISOString(),
        status: 'processing',
      }),
    ).resolves.toBe(true);
  });
});
