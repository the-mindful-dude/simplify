import {
  bigint,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const organizations = pgTable(
  'organizations',
  {
    id: text('id').primaryKey(),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    createdByUserId: text('created_by_user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('organizations_slug_unique').on(table.slug)],
);

export const organizationMemberships = pgTable(
  'organization_memberships',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    role: text('role').notNull(),
    status: text('status').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, mode: 'date' }),
    removedAt: timestamp('removed_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    uniqueIndex('organization_memberships_org_user_unique').on(table.organizationId, table.userId),
    index('organization_memberships_user_status_idx').on(table.userId, table.status),
    check(
      'organization_memberships_role_check',
      sql`${table.role} in ('owner', 'admin', 'publisher', 'maintainer', 'member')`,
    ),
    check(
      'organization_memberships_status_check',
      sql`${table.status} in ('pending', 'active', 'suspended', 'removed')`,
    ),
  ],
);

export const organizationAuditEvents = pgTable(
  'organization_audit_events',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    actorUserId: text('actor_user_id').notNull(),
    subjectUserId: text('subject_user_id').notNull(),
    action: text('action').notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true, mode: 'date' }).notNull(),
    metadata: jsonb('metadata').$type<Readonly<Record<string, string>>>().notNull().default({}),
  },
  (table) => [
    index('organization_audit_events_org_time_idx').on(table.organizationId, table.occurredAt),
  ],
);

export const githubAccountConnections = pgTable(
  'github_account_connections',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    githubAccountId: text('github_account_id').notNull(),
    accountType: text('account_type').notNull(),
    accountLogin: text('account_login').notNull(),
    installationId: bigint('installation_id', { mode: 'number' }).notNull(),
    status: text('status').notNull(),
    connectedAt: timestamp('connected_at', { withTimezone: true, mode: 'date' }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull(),
    disconnectedAt: timestamp('disconnected_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    uniqueIndex('github_account_connections_org_unique').on(table.organizationId),
    index('github_account_connections_installation_idx').on(table.installationId),
    index('github_account_connections_account_idx').on(table.githubAccountId),
    check(
      'github_account_connections_type_check',
      sql`${table.accountType} in ('User', 'Organization')`,
    ),
    check(
      'github_account_connections_status_check',
      sql`${table.status} in ('active', 'suspended', 'revoked', 'disconnected')`,
    ),
  ],
);

export const webhookDeliveries = pgTable(
  'github_webhook_deliveries',
  {
    deliveryId: text('delivery_id').primaryKey(),
    event: text('event').notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true, mode: 'date' }).notNull(),
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'date' }).notNull(),
    status: text('status').notNull(),
    error: text('error'),
    processedAt: timestamp('processed_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('github_webhook_deliveries_status_claimed_idx').on(table.status, table.claimedAt),
    check(
      'github_webhook_deliveries_status_check',
      sql`${table.status} in ('processing', 'processed', 'failed')`,
    ),
  ],
);
