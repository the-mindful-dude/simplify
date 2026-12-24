import { eq } from 'drizzle-orm';

import type { Database } from './client.js';
import { githubAccountConnections } from './schema.js';

export interface DurableGitHubAccountConnection {
  readonly id: string;
  readonly organizationId: string;
  readonly githubAccountId: string;
  readonly accountType: 'User' | 'Organization';
  readonly accountLogin: string;
  readonly installationId: number;
  readonly status: 'active' | 'suspended' | 'revoked' | 'disconnected';
  readonly connectedAt: string;
  readonly updatedAt: string;
  readonly disconnectedAt?: string;
}

export interface DurableGitHubAccountConnectionStore {
  findByOrganizationId(organizationId: string): Promise<DurableGitHubAccountConnection | undefined>;
  findByInstallationId(installationId: number): Promise<readonly DurableGitHubAccountConnection[]>;
  save(connection: DurableGitHubAccountConnection): Promise<void>;
  saveMany(connections: readonly DurableGitHubAccountConnection[]): Promise<void>;
}

function toConnection(
  row: typeof githubAccountConnections.$inferSelect,
): DurableGitHubAccountConnection {
  return {
    id: row.id,
    organizationId: row.organizationId,
    githubAccountId: row.githubAccountId,
    accountType: row.accountType as DurableGitHubAccountConnection['accountType'],
    accountLogin: row.accountLogin,
    installationId: row.installationId,
    status: row.status as DurableGitHubAccountConnection['status'],
    connectedAt: row.connectedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.disconnectedAt ? { disconnectedAt: row.disconnectedAt.toISOString() } : {}),
  };
}

export function createPostgresGitHubAccountConnectionStore(
  database: Database,
): DurableGitHubAccountConnectionStore {
  return {
    async findByOrganizationId(organizationId) {
      const [row] = await database
        .select()
        .from(githubAccountConnections)
        .where(eq(githubAccountConnections.organizationId, organizationId))
        .limit(1);
      return row ? toConnection(row) : undefined;
    },
    async findByInstallationId(installationId) {
      const rows = await database
        .select()
        .from(githubAccountConnections)
        .where(eq(githubAccountConnections.installationId, installationId));
      return rows.map(toConnection);
    },
    async save(connection) {
      await database
        .insert(githubAccountConnections)
        .values({
          id: connection.id,
          organizationId: connection.organizationId,
          githubAccountId: connection.githubAccountId,
          accountType: connection.accountType,
          accountLogin: connection.accountLogin,
          installationId: connection.installationId,
          status: connection.status,
          connectedAt: new Date(connection.connectedAt),
          updatedAt: new Date(connection.updatedAt),
          disconnectedAt: connection.disconnectedAt ? new Date(connection.disconnectedAt) : null,
        })
        .onConflictDoUpdate({
          target: githubAccountConnections.organizationId,
          set: {
            id: connection.id,
            githubAccountId: connection.githubAccountId,
            accountType: connection.accountType,
            accountLogin: connection.accountLogin,
            installationId: connection.installationId,
            status: connection.status,
            connectedAt: new Date(connection.connectedAt),
            updatedAt: new Date(connection.updatedAt),
            disconnectedAt: connection.disconnectedAt ? new Date(connection.disconnectedAt) : null,
          },
        });
    },
    async saveMany(connections) {
      await database.transaction(async (transaction) => {
        for (const connection of connections) {
          await transaction
            .insert(githubAccountConnections)
            .values({
              id: connection.id,
              organizationId: connection.organizationId,
              githubAccountId: connection.githubAccountId,
              accountType: connection.accountType,
              accountLogin: connection.accountLogin,
              installationId: connection.installationId,
              status: connection.status,
              connectedAt: new Date(connection.connectedAt),
              updatedAt: new Date(connection.updatedAt),
              disconnectedAt: connection.disconnectedAt
                ? new Date(connection.disconnectedAt)
                : null,
            })
            .onConflictDoUpdate({
              target: githubAccountConnections.organizationId,
              set: {
                id: connection.id,
                githubAccountId: connection.githubAccountId,
                accountType: connection.accountType,
                accountLogin: connection.accountLogin,
                installationId: connection.installationId,
                status: connection.status,
                connectedAt: new Date(connection.connectedAt),
                updatedAt: new Date(connection.updatedAt),
                disconnectedAt: connection.disconnectedAt
                  ? new Date(connection.disconnectedAt)
                  : null,
              },
            });
        }
      });
    },
  };
}
