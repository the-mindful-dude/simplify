import type {
  OrganizationAuditEvent,
  OrganizationMembership,
} from './model.js';

/**
 * A transaction must provide serializable membership mutations for a single
 * organization. Production adapters should lock the organization row (or use
 * serializable isolation) before evaluating owner-count invariants.
 *
 * Audit events and membership writes must commit or roll back together.
 */
export interface OrganizationTransaction {
  findMembership(
    organizationId: string,
    userId: string,
  ): Promise<OrganizationMembership | undefined>;
  listMemberships(organizationId: string): Promise<readonly OrganizationMembership[]>;
  saveMembership(membership: OrganizationMembership): Promise<void>;
  appendAuditEvent(event: OrganizationAuditEvent): Promise<void>;
}

export interface OrganizationStore {
  transaction<T>(work: (transaction: OrganizationTransaction) => Promise<T>): Promise<T>;
}
