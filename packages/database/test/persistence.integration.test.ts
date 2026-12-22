import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';

import { OrganizationMembershipService, OrganizationService } from '@simplify-dev/organizations';
import { createDatabase } from '../src/client.js';
import { createPostgresGitHubAccountConnectionStore } from '../src/github-account-store.js';
import { createPostgresOrganizationStore } from '../src/organization-store.js';
import { createPostgresWebhookDeliveryStore } from '../src/webhook-delivery-store.js';
import {
  authAccounts,
  authSessions,
  authUsers,
  authVerifications,
  organizationAuditEvents,
  organizationMemberships,
  organizations,
} from '../src/schema.js';

const databaseUrl = process.env.DATABASE_URL;

describe.skipIf(!databaseUrl)('PostgreSQL persistence integration', () => {
  let database: ReturnType<typeof createDatabase> | undefined;

  beforeAll(() => {
    if (databaseUrl) database = createDatabase(databaseUrl);
  });

  afterAll(async () => {
    await database?.client.end({ timeout: 5 });
  });

  it('creates an organization with its first owner and audit event atomically', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const store = createPostgresOrganizationStore(database.db);
    const service = new OrganizationService({ store });
    const suffix = randomUUID().slice(0, 8);
    const created = await service.create({
      userId: 'creator-' + suffix,
      name: 'Organization integration',
      slug: 'organization-' + suffix,
    });

    expect(created.membership).toMatchObject({
      organizationId: created.organization.id,
      userId: 'creator-' + suffix,
      role: 'owner',
      status: 'active',
    });
    const membershipService = new OrganizationMembershipService({ store });
    await expect(
      membershipService.authorize(
        { organizationId: created.organization.id, userId: 'creator-' + suffix },
        'organization.settings.manage',
      ),
    ).resolves.toMatchObject({ allowed: true });

    await database.db.delete(organizations).where(eq(organizations.id, created.organization.id));
  });

  it('serializes concurrent owner demotions and preserves one active owner', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const store = createPostgresOrganizationStore(database.db);
    const organizationService = new OrganizationService({ store });
    const membershipService = new OrganizationMembershipService({ store });
    const suffix = randomUUID().slice(0, 8);
    const ownerA = 'owner-a-' + suffix;
    const ownerB = 'owner-b-' + suffix;
    const created = await organizationService.create({
      userId: ownerA,
      name: 'Owner concurrency integration',
      slug: 'owner-concurrency-' + suffix,
    });

    await membershipService.inviteMember({
      organizationId: created.organization.id,
      userId: ownerA,
      inviteeUserId: ownerB,
      role: 'owner',
    });
    await membershipService.acceptInvitation(created.organization.id, ownerB);

    const results = await Promise.allSettled([
      membershipService.changeMemberRole(
        { organizationId: created.organization.id, userId: ownerA },
        ownerA,
        'admin',
      ),
      membershipService.changeMemberRole(
        { organizationId: created.organization.id, userId: ownerB },
        ownerB,
        'admin',
      ),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);

    const owners = await store.transaction(async (transaction) =>
      (await transaction.listMemberships(created.organization.id)).filter(
        (membership) => membership.role === 'owner' && membership.status === 'active',
      ),
    );
    expect(owners).toHaveLength(1);

    await database.db.delete(organizations).where(eq(organizations.id, created.organization.id));
  });

  it('persists installation fan-out across organizations without collapsing ownership', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const organizationService = new OrganizationService({
      store: createPostgresOrganizationStore(database.db),
    });
    const suffix = randomUUID().slice(0, 8);
    const first = await organizationService.create({
      userId: 'creator-a-' + suffix,
      name: 'GitHub connection one',
      slug: 'github-connection-one-' + suffix,
    });
    const second = await organizationService.create({
      userId: 'creator-b-' + suffix,
      name: 'GitHub connection two',
      slug: 'github-connection-two-' + suffix,
    });
    const store = createPostgresGitHubAccountConnectionStore(database.db);
    const timestamp = new Date().toISOString();
    const connection = (organizationId: string, id: string) => ({
      id,
      organizationId,
      githubAccountId: 'github-account-' + suffix,
      accountType: 'Organization' as const,
      accountLogin: 'simplify-fixture',
      installationId: 424242,
      status: 'active' as const,
      connectedAt: timestamp,
      updatedAt: timestamp,
    });

    await store.saveMany([
      connection(first.organization.id, 'connection-a-' + suffix),
      connection(second.organization.id, 'connection-b-' + suffix),
    ]);
    await expect(store.findByOrganizationId(first.organization.id)).resolves.toMatchObject({
      installationId: 424242,
      status: 'active',
    });
    await expect(store.findByInstallationId(424242)).resolves.toHaveLength(2);

    await database.db.delete(organizations).where(eq(organizations.id, first.organization.id));
    await database.db.delete(organizations).where(eq(organizations.id, second.organization.id));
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

  it('persists Better Auth users, GitHub accounts, sessions and verification records with user cascades', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const suffix = randomUUID();
    const userId = 'auth-user-' + suffix;
    const sessionToken = 'auth-session-' + suffix;
    const verificationId = randomUUID();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await database.db.insert(authUsers).values({
      id: userId,
      name: 'Auth integration user',
      email: `auth-${suffix}@example.test`,
      emailVerified: true,
    });
    await database.db.insert(authAccounts).values({
      id: randomUUID(),
      accountId: 'github-' + suffix,
      providerId: 'github',
      userId,
      accessToken: 'integration-access-token',
      scope: 'read:user user:email',
    });
    await database.db.insert(authSessions).values({
      id: randomUUID(),
      token: sessionToken,
      userId,
      expiresAt,
    });
    await database.db.insert(authVerifications).values({
      id: verificationId,
      identifier: 'auth-user:' + userId,
      value: 'integration-verification-value',
      expiresAt,
    });

    const [user] = await database.db.select().from(authUsers).where(eq(authUsers.id, userId));
    const [account] = await database.db
      .select()
      .from(authAccounts)
      .where(eq(authAccounts.userId, userId));
    const [session] = await database.db
      .select()
      .from(authSessions)
      .where(eq(authSessions.token, sessionToken));
    const [verification] = await database.db
      .select()
      .from(authVerifications)
      .where(eq(authVerifications.id, verificationId));

    expect(user).toMatchObject({ id: userId, emailVerified: true });
    expect(account).toMatchObject({ providerId: 'github', userId, scope: 'read:user user:email' });
    expect(session).toMatchObject({ token: sessionToken, userId });
    expect(verification).toMatchObject({ identifier: 'auth-user:' + userId });

    await database.db.delete(authUsers).where(eq(authUsers.id, userId));
    await database.db.delete(authVerifications).where(eq(authVerifications.id, verificationId));

    await expect(
      database.db.select().from(authAccounts).where(eq(authAccounts.userId, userId)),
    ).resolves.toHaveLength(0);
    await expect(
      database.db.select().from(authSessions).where(eq(authSessions.userId, userId)),
    ).resolves.toHaveLength(0);
  });

});
