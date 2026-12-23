import { and, asc, eq, sql } from 'drizzle-orm';

import type {
  Organization,
  OrganizationAuditEvent,
  OrganizationMembership,
  OrganizationMembershipSummary,
  OrganizationMemberSummary,
  OrganizationStore,
  OrganizationTransaction,
} from '@simplify-dev/organizations';

import type { Database } from './client.js';
import { authUsers } from './schema.js';
import { organizationAuditEvents, organizationMemberships, organizations } from './schema.js';

function toOrganization(row: typeof organizations.$inferSelect): Organization {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    createdByUserId: row.createdByUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toMembership(row: typeof organizationMemberships.$inferSelect): OrganizationMembership {
  return {
    id: row.id,
    organizationId: row.organizationId,
    userId: row.userId,
    role: row.role as OrganizationMembership['role'],
    status: row.status as OrganizationMembership['status'],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.acceptedAt ? { acceptedAt: row.acceptedAt.toISOString() } : {}),
    ...(row.removedAt ? { removedAt: row.removedAt.toISOString() } : {}),
  };
}

export function createPostgresOrganizationStore(database: Database): OrganizationStore {
  return {
    transaction: <T>(work: (transaction: OrganizationTransaction) => Promise<T>) =>
      database.transaction(async (tx) => {
        const transaction: OrganizationTransaction = {
          lockOrganization: async (organizationId) => {
            const [organization] = await tx
              .select({ id: organizations.id })
              .from(organizations)
              .where(eq(organizations.id, organizationId))
              .for('update')
              .limit(1);
            if (!organization) throw new Error('The organization does not exist.');
          },
          createOrganization: async (organization: Organization) => {
            const inserted = await tx
              .insert(organizations)
              .values({
                id: organization.id,
                slug: organization.slug,
                name: organization.name,
                createdByUserId: organization.createdByUserId,
                createdAt: new Date(organization.createdAt),
                updatedAt: new Date(organization.updatedAt),
              })
              .onConflictDoNothing({ target: organizations.slug })
              .returning({ id: organizations.id });
            return inserted.length === 1;
          },
          findMembership: async (organizationId, userId) => {
            const [row] = await tx
              .select()
              .from(organizationMemberships)
              .where(
                and(
                  eq(organizationMemberships.organizationId, organizationId),
                  eq(organizationMemberships.userId, userId),
                ),
              )
              .limit(1);
            return row ? toMembership(row) : undefined;
          },
          listOrganizationsForUser: async (
            userId,
          ): Promise<readonly OrganizationMembershipSummary[]> => {
            const rows = await tx
              .select({ organization: organizations, membership: organizationMemberships })
              .from(organizations)
              .innerJoin(
                organizationMemberships,
                eq(organizationMemberships.organizationId, organizations.id),
              )
              .where(
                and(
                  eq(organizationMemberships.userId, userId),
                  eq(organizationMemberships.status, 'active'),
                ),
              )
              .orderBy(asc(organizations.name));
            return rows.map((row) => ({
              organization: toOrganization(row.organization),
              membership: toMembership(row.membership),
            }));
          },
          listPendingInvitationsForUser: async (
            userId,
          ): Promise<readonly OrganizationMembershipSummary[]> => {
            const rows = await tx
              .select({ organization: organizations, membership: organizationMemberships })
              .from(organizations)
              .innerJoin(
                organizationMemberships,
                eq(organizationMemberships.organizationId, organizations.id),
              )
              .where(
                and(
                  eq(organizationMemberships.userId, userId),
                  eq(organizationMemberships.status, 'pending'),
                ),
              )
              .orderBy(asc(organizations.name));
            return rows.map((row) => ({
              organization: toOrganization(row.organization),
              membership: toMembership(row.membership),
            }));
          },
          listOrganizationMembers: async (
            organizationId,
          ): Promise<readonly OrganizationMemberSummary[]> => {
            const rows = await tx
              .select({ membership: organizationMemberships, user: authUsers })
              .from(organizationMemberships)
              .innerJoin(authUsers, eq(authUsers.id, organizationMemberships.userId))
              .where(
                and(
                  eq(organizationMemberships.organizationId, organizationId),
                  // Pending invitations are visible to managers; removed/suspended accounts
                  // are retained in the audit trail but not in the active directory.
                  // The API's manager permission is checked by the domain service.
                ),
              )
              .orderBy(asc(authUsers.name));
            return rows
              .filter((row) => row.membership.status === 'active' || row.membership.status === 'pending')
              .map((row) => ({
                membership: toMembership(row.membership),
                user: {
                  id: row.user.id,
                  name: row.user.name,
                  email: row.user.email,
                  emailVerified: row.user.emailVerified,
                  ...(row.user.image ? { image: row.user.image } : {}),
                },
              }));
          },
          findUserByEmail: async (email) => {
            const [row] = await tx
              .select()
              .from(authUsers)
              .where(eq(sql`lower(${authUsers.email})`, email))
              .limit(1);
            return row
              ? {
                  id: row.id,
                  name: row.name,
                  email: row.email,
                  emailVerified: row.emailVerified,
                  ...(row.image ? { image: row.image } : {}),
                }
              : undefined;
          },
          listMemberships: async (organizationId) => {
            const rows = await tx
              .select()
              .from(organizationMemberships)
              .where(eq(organizationMemberships.organizationId, organizationId));
            return rows.map(toMembership);
          },
          saveMembership: async (membership) => {
            await tx
              .insert(organizationMemberships)
              .values({
                id: membership.id,
                organizationId: membership.organizationId,
                userId: membership.userId,
                role: membership.role,
                status: membership.status,
                createdAt: new Date(membership.createdAt),
                updatedAt: new Date(membership.updatedAt),
                acceptedAt: membership.acceptedAt ? new Date(membership.acceptedAt) : null,
                removedAt: membership.removedAt ? new Date(membership.removedAt) : null,
              })
              .onConflictDoUpdate({
                target: [organizationMemberships.organizationId, organizationMemberships.userId],
                set: {
                  role: membership.role,
                  status: membership.status,
                  updatedAt: new Date(membership.updatedAt),
                  acceptedAt: membership.acceptedAt ? new Date(membership.acceptedAt) : null,
                  removedAt: membership.removedAt ? new Date(membership.removedAt) : null,
                },
              });
          },
          appendAuditEvent: async (event: OrganizationAuditEvent) => {
            await tx.insert(organizationAuditEvents).values({
              id: event.id,
              organizationId: event.organizationId,
              actorUserId: event.actorUserId,
              subjectUserId: event.subjectUserId,
              action: event.action,
              occurredAt: new Date(event.occurredAt),
              metadata: event.metadata,
            });
          },
        };

        return work(transaction);
      }),
  };
}
