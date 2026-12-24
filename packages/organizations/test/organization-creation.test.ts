import { describe, expect, it } from 'vitest';

import { OrganizationService } from '../src/index.js';
import type {
  Organization,
  OrganizationAuditEvent,
  OrganizationMembership,
  OrganizationStore,
  OrganizationTransaction,
} from '../src/index.js';

class OrganizationMemoryStore implements OrganizationStore {
  readonly organizations = new Map<string, Organization>();
  readonly memberships = new Map<string, OrganizationMembership>();
  readonly auditEvents: OrganizationAuditEvent[] = [];

  async transaction<T>(work: (transaction: OrganizationTransaction) => Promise<T>): Promise<T> {
    const organizations = new Map(this.organizations);
    const memberships = new Map(this.memberships);
    const auditEvents = [...this.auditEvents];
    const transaction: OrganizationTransaction = {
      lockOrganization: async () => undefined,
      createOrganization: async (organization) => {
        if ([...organizations.values()].some((item) => item.slug === organization.slug))
          return false;
        organizations.set(organization.id, organization);
        return true;
      },
      findMembership: async (organizationId, userId) =>
        memberships.get(organizationId + ':' + userId),
      listMemberships: async (organizationId) =>
        [...memberships.values()].filter((item) => item.organizationId === organizationId),
      listPendingInvitationsForUser: async () => [],
      listOrganizationMembers: async () => [],
      findUserByEmail: async () => undefined,
      listOrganizationsForUser: async (userId) =>
        [...memberships.values()]
          .filter((item) => item.userId === userId && item.status === 'active')
          .flatMap((membership) => {
            const organization = [...organizations.values()].find(
              (item) => item.id === membership.organizationId,
            );
            return organization ? [{ organization, membership }] : [];
          }),
      saveMembership: async (membership) => {
        memberships.set(membership.organizationId + ':' + membership.userId, membership);
      },
      appendAuditEvent: async (event) => {
        auditEvents.push(event);
      },
    };
    const result = await work(transaction);
    this.organizations.clear();
    for (const [key, value] of organizations) this.organizations.set(key, value);
    this.memberships.clear();
    for (const [key, value] of memberships) this.memberships.set(key, value);
    this.auditEvents.splice(0, this.auditEvents.length, ...auditEvents);
    return result;
  }
}

describe('organization creation', () => {
  it('creates the organization, first owner and audit event in one transaction', async () => {
    const store = new OrganizationMemoryStore();
    const service = new OrganizationService({
      store,
      now: () => new Date('2026-12-21T14:00:00.000Z'),
      createId: (() => {
        let next = 0;
        return () => 'generated-' + ++next;
      })(),
    });

    const result = await service.create({
      userId: 'user-1',
      name: '  Simplify   Engineering  ',
      slug: 'Simplify Engineering',
    });

    expect(result.organization).toMatchObject({
      id: 'generated-1',
      name: 'Simplify Engineering',
      slug: 'simplify-engineering',
      createdByUserId: 'user-1',
    });
    expect(result.membership).toMatchObject({
      id: 'generated-2',
      organizationId: 'generated-1',
      userId: 'user-1',
      role: 'owner',
      status: 'active',
    });
    expect(store.auditEvents).toMatchObject([
      {
        id: 'generated-3',
        organizationId: 'generated-1',
        actorUserId: 'user-1',
        action: 'organization.created',
      },
    ]);
  });

  it('lists only organizations with an active membership for the authenticated user', async () => {
    const store = new OrganizationMemoryStore();
    const service = new OrganizationService({ store });
    const first = await service.create({ userId: 'user-1', name: 'First Organization' });
    const second = await service.create({ userId: 'user-2', name: 'Second Organization' });
    await store.transaction(async (transaction) => {
      await transaction.saveMembership({
        ...second.membership,
        userId: 'user-1',
        id: 'shared-membership',
      });
    });
    const results = await service.listForUser('user-1');
    expect(results.map((entry) => entry.organization.id)).toEqual([
      first.organization.id,
      second.organization.id,
    ]);
    expect(results.every((entry) => entry.membership.status === 'active')).toBe(true);
    await expect(service.listForUser(' ')).rejects.toMatchObject({ code: 'invalid_input' });
  });

  it('rejects duplicate slugs without committing partial state', async () => {
    const store = new OrganizationMemoryStore();
    const service = new OrganizationService({
      store,
      createId: (() => {
        let next = 0;
        return () => 'generated-' + ++next;
      })(),
    });

    await service.create({ userId: 'user-1', name: 'Simplify', slug: 'simplify' });
    await expect(
      service.create({ userId: 'user-2', name: 'Another name', slug: 'simplify' }),
    ).rejects.toMatchObject({ code: 'organization_slug_taken' });
    expect(store.organizations.size).toBe(1);
    expect(store.memberships.size).toBe(1);
    expect(store.auditEvents).toHaveLength(1);
  });

  it('rejects invalid names and creator identities before opening a transaction', async () => {
    const store = new OrganizationMemoryStore();
    const service = new OrganizationService({ store });
    await expect(service.create({ userId: '', name: 'Simplify' })).rejects.toMatchObject({
      code: 'invalid_input',
    });
    await expect(service.create({ userId: 'user-1', name: '   ' })).rejects.toMatchObject({
      code: 'invalid_input',
    });
    expect(store.organizations.size).toBe(0);
  });
});
