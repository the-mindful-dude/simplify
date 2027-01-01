import {
  closeDatabase,
  createGitHubAccountConnectionStore as createDatabaseGitHubAccountConnectionStore,
  createGitHubInstallationStateStore as createDatabaseGitHubInstallationStateStore,
  createOrganizationStore as createDatabaseOrganizationStore,
  createPublicationStore as createDatabasePublicationStore,
  createWebhookDeliveryStore as createDatabaseWebhookDeliveryStore,
} from '@simplify-dev/database/server';

import type {
  GitHubAccountConnectionStore,
  GitHubInstallationStateStore,
  WebhookDeliveryStore,
} from '@simplify-dev/github';
import type { OrganizationStore } from '@simplify-dev/organizations';

/**
 * Private server composition boundary for PostgreSQL-backed domain ports.
 * Provider and domain packages remain independent of database implementation.
 */
export function createOrganizationStore(connectionString?: string): OrganizationStore {
  return createDatabaseOrganizationStore(connectionString);
}

export function createGitHubInstallationStateStore(
  connectionString?: string,
): GitHubInstallationStateStore {
  return createDatabaseGitHubInstallationStateStore(connectionString);
}

export function createWebhookDeliveryStore(connectionString?: string): WebhookDeliveryStore {
  return createDatabaseWebhookDeliveryStore(connectionString);
}

export function createGitHubAccountConnectionStore(
  connectionString?: string,
): GitHubAccountConnectionStore {
  return createDatabaseGitHubAccountConnectionStore(connectionString);
}

export function createPublicationStore(connectionString?: string) {
  return createDatabasePublicationStore(connectionString);
}

export const closeServerPersistence = closeDatabase;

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
} from '@simplify-dev/database/server';
