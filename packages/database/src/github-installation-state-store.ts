import { and, eq, gt, lt } from 'drizzle-orm';
import type { Database } from './client.js';
import { githubInstallationStates } from './schema.js';
export interface DurableGitHubInstallationState {
  readonly stateHash: string;
  readonly organizationId: string;
  readonly userId: string;
  readonly expiresAt: string;
}
export interface DurableGitHubInstallationStateStore {
  create(state: DurableGitHubInstallationState): Promise<void>;
  consume(
    stateHash: string,
    now: string,
  ): Promise<Omit<DurableGitHubInstallationState, 'stateHash'> | undefined>;
}
export function createPostgresGitHubInstallationStateStore(
  database: Database,
): DurableGitHubInstallationStateStore {
  return {
    async create(state) {
      await database
        .delete(githubInstallationStates)
        .where(lt(githubInstallationStates.expiresAt, new Date()));
      await database
        .insert(githubInstallationStates)
        .values({
          stateHash: state.stateHash,
          organizationId: state.organizationId,
          userId: state.userId,
          expiresAt: new Date(state.expiresAt),
        });
    },
    async consume(stateHash, now) {
      const [row] = await database
        .delete(githubInstallationStates)
        .where(
          and(
            eq(githubInstallationStates.stateHash, stateHash),
            gt(githubInstallationStates.expiresAt, new Date(now)),
          ),
        )
        .returning({
          organizationId: githubInstallationStates.organizationId,
          userId: githubInstallationStates.userId,
          expiresAt: githubInstallationStates.expiresAt,
        });
      return row
        ? {
            organizationId: row.organizationId,
            userId: row.userId,
            expiresAt: row.expiresAt.toISOString(),
          }
        : undefined;
    },
  };
}
