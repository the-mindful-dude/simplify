import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';

import { OrganizationMembershipService, OrganizationService } from '@simplify-dev/organizations';

import { createDatabase } from '../src/client.js';
import { createPostgresOrganizationStore } from '../src/organization-store.js';
import { authUsers, organizationMemberships, organizations } from '../src/schema.js';

const databaseUrl = process.env.DATABASE_URL;

describe.skipIf(!databaseUrl)('PostgreSQL organization concurrency', () => {
  let database: ReturnType<typeof createDatabase> | undefined;

  beforeAll(() => {
    if (databaseUrl) database = createDatabase(databaseUrl);
  });

  afterAll(async () => {
    await database?.client.end({ timeout: 5 });
  });

  it('lists only organizations for active memberships and returns the persisted role', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const store = createPostgresOrganizationStore(database.db);
    const service = new OrganizationService({ store });
    const userId = randomUUID();
    const { organization } = await service.create({
      userId,
      name: 'Organization directory integration',
      slug: `directory-${randomUUID().slice(0, 12)}`,
    });
    try {
      await expect(service.listForUser(userId)).resolves.toMatchObject([
        { organization: { id: organization.id }, membership: { role: 'owner', status: 'active' } },
      ]);
      await database.db
        .update(organizationMemberships)
        .set({ status: 'suspended' })
        .where(eq(organizationMemberships.organizationId, organization.id));
      await expect(service.listForUser(userId)).resolves.toEqual([]);
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, organization.id));
    }
  });

  it('supports persisted member discovery, verified-email invitations, acceptance and revocation', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');
    const store = createPostgresOrganizationStore(database.db);
    const organizationService = new OrganizationService({ store });
    const membershipService = new OrganizationMembershipService({ store });
    const ownerId = randomUUID();
    const inviteeId = randomUUID();
    const email = `member-${randomUUID()}@example.test`;
    const { organization } = await organizationService.create({
      userId: ownerId,
      name: 'Member lifecycle integration',
      slug: `member-lifecycle-${randomUUID().slice(0, 12)}`,
    });

    try {
      await database.db.insert(authUsers).values({
        id: ownerId,
        name: 'Integration Owner',
        email: `owner-${randomUUID()}@example.test`,
        emailVerified: true,
      });
      await database.db.insert(authUsers).values({
        id: inviteeId,
        name: 'Integration Invitee',
        email,
        emailVerified: true,
      });

      await expect(
        store.transaction((transaction) => transaction.findUserByEmail(email)),
      ).resolves.toMatchObject({ id: inviteeId, email, emailVerified: true });

      await membershipService.inviteMember({
        organizationId: organization.id,
        userId: ownerId,
        inviteeUserId: inviteeId,
        role: 'publisher',
      });
      await expect(
        membershipService.listPendingInvitationsForUser(inviteeId),
      ).resolves.toMatchObject([
        {
          organization: { id: organization.id },
          membership: { status: 'pending', role: 'publisher' },
        },
      ]);
      await expect(
        membershipService.listMembers({ organizationId: organization.id, userId: ownerId }),
      ).resolves.toMatchObject([
        { user: { id: inviteeId, email }, membership: { role: 'publisher', status: 'pending' } },
        {
          user: { id: ownerId, name: 'Integration Owner' },
          membership: { role: 'owner', status: 'active' },
        },
      ]);

      await membershipService.acceptInvitation(organization.id, inviteeId);
      await expect(membershipService.listPendingInvitationsForUser(inviteeId)).resolves.toEqual([]);
      await expect(
        membershipService.listMembers({ organizationId: organization.id, userId: ownerId }),
      ).resolves.toMatchObject([
        { user: { id: inviteeId, email }, membership: { role: 'publisher', status: 'active' } },
        { user: { id: ownerId }, membership: { role: 'owner', status: 'active' } },
      ]);

      await membershipService.removeMember(
        { organizationId: organization.id, userId: ownerId },
        inviteeId,
      );
      await expect(
        membershipService.listMembers({ organizationId: organization.id, userId: ownerId }),
      ).resolves.toHaveLength(1);
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, organization.id));
      await database.db.delete(authUsers).where(eq(authUsers.id, ownerId));
      await database.db.delete(authUsers).where(eq(authUsers.id, inviteeId));
    }
  });

  it('serializes concurrent owner removals and preserves one active owner', async () => {
    if (!database) throw new Error('DATABASE_URL was not configured for this integration suite.');

    const store = createPostgresOrganizationStore(database.db);
    const organizationService = new OrganizationService({ store });
    const membershipService = new OrganizationMembershipService({ store });
    const firstOwnerId = randomUUID();
    const secondOwnerId = randomUUID();
    const { organization } = await organizationService.create({
      userId: firstOwnerId,
      name: 'Concurrent owner invariant',
      slug: `owner-invariant-${randomUUID().slice(0, 12)}`,
    });

    try {
      await membershipService.inviteMember({
        organizationId: organization.id,
        userId: firstOwnerId,
        inviteeUserId: secondOwnerId,
        role: 'owner',
      });
      await membershipService.acceptInvitation(organization.id, secondOwnerId);

      const results = await Promise.allSettled([
        membershipService.removeMember(
          { organizationId: organization.id, userId: firstOwnerId },
          firstOwnerId,
        ),
        membershipService.removeMember(
          { organizationId: organization.id, userId: secondOwnerId },
          secondOwnerId,
        ),
      ]);

      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      const rejection = results.find((result) => result.status === 'rejected');
      expect(rejection).toMatchObject({
        status: 'rejected',
        reason: { code: 'last_owner' },
      });

      const remainingOwners = await database.db
        .select()
        .from(organizationMemberships)
        .where(eq(organizationMemberships.organizationId, organization.id));
      expect(
        remainingOwners.filter(
          (membership) => membership.role === 'owner' && membership.status === 'active',
        ),
      ).toHaveLength(1);
    } finally {
      await database.db.delete(organizations).where(eq(organizations.id, organization.id));
    }
  });
});
