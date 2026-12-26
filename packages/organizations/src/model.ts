export const ORGANIZATION_ROLES = ['owner', 'admin', 'publisher', 'maintainer', 'member'] as const;

export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export type MembershipStatus = 'pending' | 'active' | 'suspended' | 'removed';

export const ORGANIZATION_PERMISSIONS = [
  'organization.read',
  'organization.settings.manage',
  'members.invite',
  'members.remove',
  'members.roles.manage',
  'github.account.read',
  'github.account.connect',
  'github.account.disconnect',
  'assets.create',
  'assets.update',
  'assets.validate',
  'assets.publish',
  'assets.deprecate',
  'assets.visibility.manage',
  'private_assets.read',
  'audit.read',
] as const;

export type OrganizationPermission = (typeof ORGANIZATION_PERMISSIONS)[number];

export interface Organization {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly createdByUserId: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface OrganizationMembership {
  readonly id: string;
  readonly organizationId: string;
  readonly userId: string;
  readonly role: OrganizationRole;
  readonly status: MembershipStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly acceptedAt?: string;
  readonly removedAt?: string;
}

export type OrganizationAuditAction =
  | 'organization.created'
  | 'membership.invited'
  | 'membership.invitation_cancelled'
  | 'membership.accepted'
  | 'membership.role_changed'
  | 'membership.removed';

export interface OrganizationAuditEvent {
  readonly id: string;
  readonly organizationId: string;
  readonly actorUserId: string;
  readonly subjectUserId: string;
  readonly action: OrganizationAuditAction;
  readonly occurredAt: string;
  readonly metadata: Readonly<Record<string, string>>;
}

export interface AuthorizationDecision {
  readonly allowed: boolean;
  readonly permission: OrganizationPermission;
  readonly reason:
    'allowed' | 'membership_not_found' | 'membership_not_active' | 'permission_denied';
  readonly membership?: OrganizationMembership;
}

export class OrganizationAuthorizationError extends Error {
  readonly code:
    | 'organization_slug_taken'
    | 'membership_not_found'
    | 'membership_not_active'
    | 'permission_denied'
    | 'member_already_exists'
    | 'invitation_not_found'
    | 'invitation_not_for_user'
    | 'last_owner'
    | 'invalid_membership_transition'
    | 'invalid_input';

  constructor(code: OrganizationAuthorizationError['code'], message: string) {
    super(message);
    this.name = 'OrganizationAuthorizationError';
    this.code = code;
  }
}
