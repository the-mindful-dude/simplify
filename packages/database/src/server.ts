import { closeDatabase, getDatabase, createDatabase } from './client.js';
import { createPostgresOrganizationStore } from './organization-store.js';
import { createPostgresGitHubAccountConnectionStore } from './github-account-store.js';
import { createPostgresGitHubInstallationStateStore } from './github-installation-state-store.js';
import { createPostgresWebhookDeliveryStore } from './webhook-delivery-store.js';
import { createPostgresPublicationStore } from './publication-store.js';
import { authAccounts, authSessions, authUsers, authVerifications } from './schema.js';

export { closeDatabase, createDatabase, getDatabase };

export function createOrganizationStore(connectionString?: string) {
  return createPostgresOrganizationStore(getDatabase(connectionString).db);
}

export function createGitHubAccountConnectionStore(connectionString?: string) {
  return createPostgresGitHubAccountConnectionStore(getDatabase(connectionString).db);
}

export function createGitHubInstallationStateStore(connectionString?: string) {
  return createPostgresGitHubInstallationStateStore(getDatabase(connectionString).db);
}

export function createWebhookDeliveryStore(connectionString?: string) {
  return createPostgresWebhookDeliveryStore(getDatabase(connectionString).db);
}

export function createPublicationStore(connectionString?: string) {
  return createPostgresPublicationStore(getDatabase(connectionString).db);
}

export { authAccounts, authSessions, authUsers, authVerifications };

export const authSchema = {
  user: authUsers,
  session: authSessions,
  account: authAccounts,
  verification: authVerifications,
} as const;

export type {
  AssetPublicationCandidate,
  PublicationFileCandidate,
  PublicationSourceProvenance,
  PublicationStore,
  PublishAssetVersionResult,
  StoredAssetPublication,
  PublicAssetDetail,
  PublicAssetSummary,
  PublicAssetCategory,
  PublicAssetStatus,
  PublicAssetTarget,
  PublicAssetQuery,
  PublicAssetPage,
  StoredPublicationFile,
  PublicationVersionCursor,
  PublicationVersionSummary,
  PublicationVersionPage,
  AssetVisibility,
  AssetVisibilityValue,
} from './publication-store.js';
