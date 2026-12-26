import { beforeEach, describe, expect, it } from 'vitest';

import { OrganizationAuthorizationError, OrganizationMembershipService } from '../src/index.js';
import type { OrganizationAuditEvent, OrganizationMembership } from '../src/index.js';
import type { OrganizationStore, OrganizationTransaction } from '../src/ports.js';

class TransactionalMemoryStore implements OrganizationStore {
  private memberships = new Map<string, OrganizationMembership>();
  private auditEvents: OrganizationAuditEvent[] = [];
  failAudit = false;

  seed(membership: OrganizationMembership): void {
    this.memberships.set(this.key(membership.organizationId, membership.userId), membership);
  }

  get(organizationId: string, userId: string): OrganizationMembership | undefined {
    return this.memberships.get(this.key(organizationId, userId));
  }

  events(): readonly OrganizationAuditEvent[] {
    return this.auditEvents;
  }

  async transaction<T>(work: (transaction: OrganizationTransaction) => Promise<T>): Promise<T> {
    const memberships = new Map(this.memberships);
    const events = [...this.auditEvents];
    const transaction: OrganizationTransaction = {
      lockOrganization: async () => undefined,
      createOrganization: async () => true,
      findMembership: async (organizationId, userId) =>
        memberships.get(this.key(organizationId, userId)),
      listMemberships: async (organizationId) =>
        [...memberships.values()].filter((item) => item.organizationId === organizationId),
      listOrganizationsForUser: async () => [],
      listPendingInvitationsForUser: async () => [],
      listOrganizationMembers: async () => [],
      findUserByEmail: async () => undefined,
      saveMembership: async (membership) => {
        memberships.set(this.key(membership.organizationId, membership.userId), membership);
      },
      appendAuditEvent: async (event) => {
        if (this.failAudit) throw new Error('audit storage unavailable');
        events.push(event);
      },
    };
    const result = await work(transaction);
    this.memberships = memberships;
    this.auditEvents = events;
    return result;
  }

  private key(organizationId: string, userId: string): string {
    return `${organizationId}:${userId}`;
  }
}

const timestamp = '2026-12-21T12:00:00.000Z';

function membership(
  userId: string,
  role: OrganizationMembership['role'],
  overrides: Partial<OrganizationMembership> = {},
): OrganizationMembership {
  return {
    id: `membership-${userId}`,
    organizationId: 'org-a',
    userId,
    role,
    status: 'active',
    createdAt: timestamp,
    updatedAt: timestamp,
    acceptedAt: timestamp,
    ...overrides,
  };
}

describe('organization membership and authorization', () => {
  let store: TransactionalMemoryStore;
  let service: OrganizationMembershipService;

  beforeEach(() => {
    store = new TransactionalMemoryStore();
    service = new OrganizationMembershipService({
      store,
      now: () => new Date('2026-12-21T13:00:00.000Z'),
      createId: (() => {
        let id = 0;
        return () => `generated-${++id}`;
      })(),
    });
    store.seed(membership('owner-1', 'owner'));
    store.seed(membership('admin-1', 'admin'));
    store.seed(membership('publisher-1', 'publisher'));
    store.seed(membership('maintainer-1', 'maintainer'));
    store.seed(membership('member-1', 'member'));
  });

  it('applies the role permission matrix without granting access to inactive members', async () => {
    await expect(
      service.authorize({ organizationId: 'org-a', userId: 'publisher-1' }, 'assets.publish'),
    ).resolves.toMatchObject({ allowed: true, reason: 'allowed' });
    await expect(
      service.authorize(
        { organizationId: 'org-a', userId: 'owner-1' },
        'assets.visibility.manage',
      ),
    ).resolves.toMatchObject({ allowed: true, reason: 'allowed' });
    await expect(
      service.authorize(
        { organizationId: 'org-a', userId: 'admin-1' },
        'assets.visibility.manage',
      ),
    ).resolves.toMatchObject({ allowed: true, reason: 'allowed' });
    await expect(
      service.authorize(
        { organizationId: 'org-a', userId: 'publisher-1' },
        'assets.visibility.manage',
      ),
    ).resolves.toMatchObject({ allowed: false, reason: 'permission_denied' });
    await expect(
      service.authorize(
        { organizationId: 'org-a', userId: 'member-1' },
        'assets.visibility.manage',
      ),
    ).resolves.toMatchObject({ allowed: false, reason: 'permission_denied' });
    await expect(
      service.authorize({ organizationId: 'org-a', userId: 'maintainer-1' }, 'assets.publish'),
    ).resolves.toMatchObject({ allowed: false, reason: 'permission_denied' });
    await expect(
      service.authorize({ organizationId: 'org-a', userId: 'member-1' }, 'github.account.connect'),
    ).resolves.toMatchObject({ allowed: false, reason: 'permission_denied' });
    store.seed(membership('pending-user', 'publisher', { status: 'pending' }));
    await expect(
      service.authorize({ organizationId: 'org-a', userId: 'pending-user' }, 'organization.read'),
    ).resolves.toMatchObject({ allowed: false, reason: 'membership_not_active' });
  });

  it('does not allow a member from another organization to authorize against this one', async () => {
    store.seed(membership('outsider', 'owner', { organizationId: 'org-b' }));
    await expect(
      service.authorize({ organizationId: 'org-a', userId: 'outsider' }, 'organization.read'),
    ).resolves.toMatchObject({ allowed: false, reason: 'membership_not_found' });
  });

  it('allows admins to invite ordinary roles but reserves owner and admin invitations for owners', async () => {
    await expect(
      service.inviteMember({
        organizationId: 'org-a',
        userId: 'admin-1',
        inviteeUserId: 'new-member',
        role: 'maintainer',
      }),
    ).resolves.toMatchObject({ status: 'pending', role: 'maintainer' });
    await expect(
      service.inviteMember({
        organizationId: 'org-a',
        userId: 'admin-1',
        inviteeUserId: 'new-admin',
        role: 'admin',
      }),
    ).rejects.toMatchObject({ code: 'permission_denied' });
    await expect(
      service.inviteMember({
        organizationId: 'org-a',
        userId: 'owner-1',
        inviteeUserId: 'new-admin',
        role: 'admin',
      }),
    ).resolves.toMatchObject({ status: 'pending', role: 'admin' });
  });

  it('rejects duplicate invitations and self-invitation', async () => {
    await service.inviteMember({
      organizationId: 'org-a',
      userId: 'owner-1',
      inviteeUserId: 'new-member',
      role: 'member',
    });
    await expect(
      service.inviteMember({
        organizationId: 'org-a',
        userId: 'owner-1',
        inviteeUserId: 'new-member',
        role: 'member',
      }),
    ).rejects.toMatchObject({ code: 'member_already_exists' });
    await expect(
      service.inviteMember({
        organizationId: 'org-a',
        userId: 'owner-1',
        inviteeUserId: 'owner-1',
        role: 'member',
      }),
    ).rejects.toMatchObject({ code: 'invalid_input' });
  });

  it('accepts an invitation only for the invited identity and records acceptance', async () => {
    await service.inviteMember({
      organizationId: 'org-a',
      userId: 'owner-1',
      inviteeUserId: 'invitee',
      role: 'publisher',
    });
    await expect(service.acceptInvitation('org-a', 'different-user')).rejects.toMatchObject({
      code: 'invitation_not_found',
    });
    await expect(service.acceptInvitation('org-a', 'invitee')).resolves.toMatchObject({
      status: 'active',
      acceptedAt: '2026-12-21T13:00:00.000Z',
    });
    expect(store.events().map((event) => event.action)).toEqual([
      'membership.invited',
      'membership.accepted',
    ]);
  });

  it('requires an owner to change roles and prevents demoting the last owner', async () => {
    await expect(
      service.changeMemberRole(
        { organizationId: 'org-a', userId: 'admin-1' },
        'member-1',
        'publisher',
      ),
    ).rejects.toMatchObject({ code: 'permission_denied' });
    await expect(
      service.changeMemberRole({ organizationId: 'org-a', userId: 'owner-1' }, 'owner-1', 'admin'),
    ).rejects.toMatchObject({ code: 'last_owner' });
    await service.inviteMember({
      organizationId: 'org-a',
      userId: 'owner-1',
      inviteeUserId: 'owner-2',
      role: 'owner',
    });
    await service.acceptInvitation('org-a', 'owner-2');
    await expect(
      service.changeMemberRole({ organizationId: 'org-a', userId: 'owner-1' }, 'owner-1', 'admin'),
    ).resolves.toMatchObject({ role: 'admin' });
  });

  it('prevents admins from removing owners or other admins', async () => {
    await expect(
      service.removeMember({ organizationId: 'org-a', userId: 'admin-1' }, 'owner-1'),
    ).rejects.toMatchObject({ code: 'permission_denied' });
    await expect(
      service.removeMember({ organizationId: 'org-a', userId: 'admin-1' }, 'admin-1'),
    ).rejects.toMatchObject({ code: 'permission_denied' });
  });

  it('allows an authorized manager to cancel a pending invitation', async () => {
    await service.inviteMember({
      organizationId: 'org-a',
      userId: 'owner-1',
      inviteeUserId: 'pending-to-cancel',
      role: 'publisher',
    });
    await expect(
      service.removeMember({ organizationId: 'org-a', userId: 'owner-1' }, 'pending-to-cancel'),
    ).resolves.toMatchObject({ status: 'removed', role: 'publisher' });
    await expect(service.acceptInvitation('org-a', 'pending-to-cancel')).rejects.toMatchObject({
      code: 'invitation_not_found',
    });
    expect(store.events().map((event) => event.action)).toContain(
      'membership.invitation_cancelled',
    );
  });

  it('prevents removal of the final owner and permits an owner handoff', async () => {
    await expect(
      service.removeMember({ organizationId: 'org-a', userId: 'owner-1' }, 'owner-1'),
    ).rejects.toMatchObject({ code: 'last_owner' });
    await service.inviteMember({
      organizationId: 'org-a',
      userId: 'owner-1',
      inviteeUserId: 'owner-2',
      role: 'owner',
    });
    await service.acceptInvitation('org-a', 'owner-2');
    await expect(
      service.removeMember({ organizationId: 'org-a', userId: 'owner-1' }, 'owner-1'),
    ).resolves.toMatchObject({ status: 'removed', role: 'owner' });
  });

  it('persists membership mutations and audit events atomically', async () => {
    store.failAudit = true;
    await expect(
      service.inviteMember({
        organizationId: 'org-a',
        userId: 'owner-1',
        inviteeUserId: 'not-committed',
        role: 'member',
      }),
    ).rejects.toThrow('audit storage unavailable');
    expect(store.get('org-a', 'not-committed')).toBeUndefined();
    expect(store.events()).toHaveLength(0);
  });

  it('does not allow a removed member to keep managing the organization', async () => {
    await service.removeMember({ organizationId: 'org-a', userId: 'admin-1' }, 'member-1');
    await expect(
      service.require({ organizationId: 'org-a', userId: 'member-1' }, 'private_assets.read'),
    ).rejects.toBeInstanceOf(OrganizationAuthorizationError);
    await expect(
      service.authorize({ organizationId: 'org-a', userId: 'member-1' }, 'organization.read'),
    ).resolves.toMatchObject({ allowed: false, reason: 'membership_not_active' });
  });
});
