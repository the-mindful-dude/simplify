import { randomUUID } from 'node:crypto';

import { ORGANIZATION_ROLES, OrganizationAuthorizationError } from './model.js';
import type {
  AuthorizationDecision,
  OrganizationAuditEvent,
  OrganizationMembership,
  OrganizationPermission,
  OrganizationRole,
} from './model.js';
import type {
  OrganizationMemberSummary,
  OrganizationMembershipSummary,
  OrganizationStore,
  OrganizationTransaction,
} from './ports.js';
import { roleHasPermission } from './permissions.js';

export interface OrganizationMembershipServiceOptions {
  readonly store: OrganizationStore;
  readonly now?: () => Date;
  readonly createId?: () => string;
}

export interface MembershipActor {
  readonly organizationId: string;
  readonly userId: string;
}

export interface InviteOrganizationMemberInput extends MembershipActor {
  readonly inviteeUserId: string;
  readonly role: OrganizationRole;
}

function requiredId(value: string, label: string): string {
  const normalized = value.trim();
  if (!normalized || normalized.length > 128) {
    throw new OrganizationAuthorizationError('invalid_input', `${label} is required.`);
  }
  return normalized;
}

function activeMembership(membership: OrganizationMembership | undefined): OrganizationMembership {
  if (!membership) {
    throw new OrganizationAuthorizationError(
      'membership_not_found',
      'The user is not a member of this organization.',
    );
  }
  if (membership.status !== 'active') {
    throw new OrganizationAuthorizationError(
      'membership_not_active',
      'The organization membership is not active.',
    );
  }
  return membership;
}

async function requirePermission(
  transaction: OrganizationTransaction,
  actor: MembershipActor,
  permission: OrganizationPermission,
): Promise<OrganizationMembership> {
  const membership = activeMembership(
    await transaction.findMembership(actor.organizationId, actor.userId),
  );
  if (!roleHasPermission(membership.role, permission)) {
    throw new OrganizationAuthorizationError(
      'permission_denied',
      `The ${membership.role} role cannot perform ${permission}.`,
    );
  }
  return membership;
}

export class OrganizationMembershipService {
  private readonly store: OrganizationStore;
  private readonly now: () => Date;
  private readonly createId: () => string;

  constructor(options: OrganizationMembershipServiceOptions) {
    this.store = options.store;
    this.now = options.now ?? (() => new Date());
    this.createId = options.createId ?? randomUUID;
  }

  async authorize(
    actor: MembershipActor,
    permission: OrganizationPermission,
  ): Promise<AuthorizationDecision> {
    const [decision] = await this.authorizeMany(actor, [permission]);
    return decision!;
  }

  /**
   * Resolves a permission snapshot from one membership read and one store
   * transaction. API consumers should use this when they need the complete
   * organization capability set for a signed-in actor.
   */
  async authorizeMany(
    actor: MembershipActor,
    permissions: readonly OrganizationPermission[],
  ): Promise<readonly AuthorizationDecision[]> {
    const organizationId = requiredId(actor.organizationId, 'Organization ID');
    const userId = requiredId(actor.userId, 'User ID');
    const requested = [...new Set(permissions)];
    return this.store.transaction(async (transaction) => {
      const membership = await transaction.findMembership(organizationId, userId);
      if (!membership) {
        return requested.map((permission) => ({
          allowed: false,
          permission,
          reason: 'membership_not_found' as const,
        }));
      }
      if (membership.status !== 'active') {
        return requested.map((permission) => ({
          allowed: false,
          permission,
          reason: 'membership_not_active' as const,
          membership,
        }));
      }
      return requested.map((permission) =>
        roleHasPermission(membership.role, permission)
          ? { allowed: true, permission, reason: 'allowed' as const, membership }
          : { allowed: false, permission, reason: 'permission_denied' as const, membership },
      );
    });
  }

  async listMembers(actor: MembershipActor): Promise<readonly OrganizationMemberSummary[]> {
    const organizationId = requiredId(actor.organizationId, 'Organization ID');
    const userId = requiredId(actor.userId, 'User ID');
    return this.store.transaction(async (transaction) => {
      await requirePermission(transaction, { organizationId, userId }, 'organization.read');
      return transaction.listOrganizationMembers(organizationId);
    });
  }

  async listPendingInvitationsForUser(
    userIdInput: string,
  ): Promise<readonly OrganizationMembershipSummary[]> {
    const userId = requiredId(userIdInput, 'User ID');
    return this.store.transaction((transaction) =>
      transaction.listPendingInvitationsForUser(userId),
    );
  }

  async require(
    actor: MembershipActor,
    permission: OrganizationPermission,
  ): Promise<OrganizationMembership> {
    const organizationId = requiredId(actor.organizationId, 'Organization ID');
    const userId = requiredId(actor.userId, 'User ID');
    return this.store.transaction((transaction) =>
      requirePermission(transaction, { organizationId, userId }, permission),
    );
  }

  async inviteMember(input: InviteOrganizationMemberInput): Promise<OrganizationMembership> {
    const organizationId = requiredId(input.organizationId, 'Organization ID');
    const actorUserId = requiredId(input.userId, 'Actor user ID');
    const inviteeUserId = requiredId(input.inviteeUserId, 'Invitee user ID');
    if (!ORGANIZATION_ROLES.includes(input.role)) {
      throw new OrganizationAuthorizationError(
        'invalid_input',
        'A valid organization role is required.',
      );
    }
    if (actorUserId === inviteeUserId) {
      throw new OrganizationAuthorizationError(
        'invalid_input',
        'An organization member cannot invite themselves.',
      );
    }

    return this.store.transaction(async (transaction) => {
      await transaction.lockOrganization(organizationId);
      const actor = await requirePermission(
        transaction,
        { organizationId, userId: actorUserId },
        'members.invite',
      );
      if (actor.role !== 'owner' && (input.role === 'owner' || input.role === 'admin')) {
        throw new OrganizationAuthorizationError(
          'permission_denied',
          'Only an organization owner can invite an owner or admin.',
        );
      }

      const previous = await transaction.findMembership(organizationId, inviteeUserId);
      if (previous && previous.status !== 'removed') {
        throw new OrganizationAuthorizationError(
          'member_already_exists',
          'The user already has an active, pending or suspended membership.',
        );
      }

      const timestamp = this.now().toISOString();
      const membership: OrganizationMembership = {
        id: this.createId(),
        organizationId,
        userId: inviteeUserId,
        role: input.role,
        status: 'pending',
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      await transaction.saveMembership(membership);
      await this.audit(transaction, {
        organizationId,
        actorUserId,
        subjectUserId: inviteeUserId,
        action: 'membership.invited',
        occurredAt: timestamp,
        metadata: { role: input.role },
      });
      return membership;
    });
  }

  async acceptInvitation(
    organizationInput: string,
    inviteeInput: string,
  ): Promise<OrganizationMembership> {
    const organizationId = requiredId(organizationInput, 'Organization ID');
    const inviteeUserId = requiredId(inviteeInput, 'User ID');

    return this.store.transaction(async (transaction) => {
      await transaction.lockOrganization(organizationId);
      const previous = await transaction.findMembership(organizationId, inviteeUserId);
      if (!previous || previous.status !== 'pending') {
        throw new OrganizationAuthorizationError(
          'invitation_not_found',
          'No pending invitation exists for this user and organization.',
        );
      }

      const timestamp = this.now().toISOString();
      const membership: OrganizationMembership = {
        ...previous,
        status: 'active',
        acceptedAt: timestamp,
        updatedAt: timestamp,
      };
      await transaction.saveMembership(membership);
      await this.audit(transaction, {
        organizationId,
        actorUserId: inviteeUserId,
        subjectUserId: inviteeUserId,
        action: 'membership.accepted',
        occurredAt: timestamp,
        metadata: { role: membership.role },
      });
      return membership;
    });
  }

  async changeMemberRole(
    actorInput: MembershipActor,
    subjectInput: string,
    nextRole: OrganizationRole,
  ): Promise<OrganizationMembership> {
    const organizationId = requiredId(actorInput.organizationId, 'Organization ID');
    const actorUserId = requiredId(actorInput.userId, 'Actor user ID');
    const subjectUserId = requiredId(subjectInput, 'Subject user ID');
    if (!ORGANIZATION_ROLES.includes(nextRole)) {
      throw new OrganizationAuthorizationError(
        'invalid_input',
        'A valid organization role is required.',
      );
    }

    return this.store.transaction(async (transaction) => {
      await transaction.lockOrganization(organizationId);
      await requirePermission(
        transaction,
        { organizationId, userId: actorUserId },
        'members.roles.manage',
      );
      const previous = activeMembership(
        await transaction.findMembership(organizationId, subjectUserId),
      );
      if (previous.role === nextRole) return previous;

      if (previous.role === 'owner' && nextRole !== 'owner') {
        await this.assertAnotherActiveOwner(transaction, organizationId, subjectUserId);
      }

      const timestamp = this.now().toISOString();
      const membership: OrganizationMembership = {
        ...previous,
        role: nextRole,
        updatedAt: timestamp,
      };
      await transaction.saveMembership(membership);
      await this.audit(transaction, {
        organizationId,
        actorUserId,
        subjectUserId,
        action: 'membership.role_changed',
        occurredAt: timestamp,
        metadata: { previousRole: previous.role, nextRole },
      });
      return membership;
    });
  }

  async removeMember(
    actorInput: MembershipActor,
    subjectInput: string,
  ): Promise<OrganizationMembership> {
    const organizationId = requiredId(actorInput.organizationId, 'Organization ID');
    const actorUserId = requiredId(actorInput.userId, 'Actor user ID');
    const subjectUserId = requiredId(subjectInput, 'Subject user ID');

    return this.store.transaction(async (transaction) => {
      await transaction.lockOrganization(organizationId);
      const actor = await requirePermission(
        transaction,
        { organizationId, userId: actorUserId },
        'members.remove',
      );
      const previous = await transaction.findMembership(organizationId, subjectUserId);
      if (!previous || previous.status === 'removed' || previous.status === 'suspended') {
        throw new OrganizationAuthorizationError(
          'membership_not_found',
          'The user has no removable organization membership.',
        );
      }
      if (actor.role !== 'owner' && (previous.role === 'owner' || previous.role === 'admin')) {
        throw new OrganizationAuthorizationError(
          'permission_denied',
          'Only an organization owner can remove another owner or admin.',
        );
      }
      if (previous.role === 'owner' && previous.status === 'active') {
        await this.assertAnotherActiveOwner(transaction, organizationId, subjectUserId);
      }

      const timestamp = this.now().toISOString();
      const membership: OrganizationMembership = {
        ...previous,
        status: 'removed',
        updatedAt: timestamp,
        removedAt: timestamp,
      };
      await transaction.saveMembership(membership);
      await this.audit(transaction, {
        organizationId,
        actorUserId,
        subjectUserId,
        action:
          previous.status === 'pending' ? 'membership.invitation_cancelled' : 'membership.removed',
        occurredAt: timestamp,
        metadata: { previousRole: previous.role },
      });
      return membership;
    });
  }

  private async assertAnotherActiveOwner(
    transaction: OrganizationTransaction,
    organizationId: string,
    excludedUserId: string,
  ): Promise<void> {
    const memberships = await transaction.listMemberships(organizationId);
    const anotherOwnerExists = memberships.some(
      (membership) =>
        membership.userId !== excludedUserId &&
        membership.role === 'owner' &&
        membership.status === 'active',
    );
    if (!anotherOwnerExists) {
      throw new OrganizationAuthorizationError(
        'last_owner',
        'An organization must retain at least one active owner.',
      );
    }
  }

  private async audit(
    transaction: OrganizationTransaction,
    input: Omit<OrganizationAuditEvent, 'id'>,
  ): Promise<void> {
    const event: OrganizationAuditEvent = {
      ...input,
      id: this.createId(),
    };
    await transaction.appendAuditEvent(event);
  }
}
