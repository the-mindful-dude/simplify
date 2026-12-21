import { and, eq } from 'drizzle-orm';

import type {
  OrganizationAuditEvent,
  OrganizationMembership,
  OrganizationStore,
  OrganizationTransaction,
} from '@simplify-dev/organizations';

import type { Database } from './client.js';
import { organizationAuditEvents, organizationMemberships } from './schema.js';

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
