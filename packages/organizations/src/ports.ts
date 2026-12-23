import type { Organization, OrganizationAuditEvent, OrganizationMembership } from './model.js';

/**
 * A transaction must provide serializable membership mutations for a single
 * organization. Production adapters should lock the organization row (or use
 * serializable isolation) before evaluating owner-count invariants.
 *
 * Audit events and membership writes must commit or roll back together.
 */
export interface OrganizationMembershipSummary {
  readonly organization: Organization;
  readonly membership: OrganizationMembership;
}

export interface OrganizationTransaction {
  /** Locks the organization row for the remainder of this transaction. */
  lockOrganization(organizationId: string): Promise<void>;
  /** Inserts an organization, returning false when its unique slug already exists. */
  createOrganization(organization: Organization): Promise<boolean>;
  findMembership(
    organizationId: string,
    userId: string,
  ): Promise<OrganizationMembership | undefined>;
  listMemberships(organizationId: string): Promise<readonly OrganizationMembership[]>;
  /** Returns organizations for which this user has an active membership. */
  listOrganizationsForUser(userId: string): Promise<readonly OrganizationMembershipSummary[]>;
  saveMembership(membership: OrganizationMembership): Promise<void>;
  appendAuditEvent(event: OrganizationAuditEvent): Promise<void>;
}

export interface OrganizationStore {
  transaction<T>(work: (transaction: OrganizationTransaction) => Promise<T>): Promise<T>;
}
