import {
  closeDatabase,
  createGitHubAccountConnectionStore,
  createWebhookDeliveryStore,
} from '@simplify-dev/database/server';

import type { GitHubAccountConnectionStore } from './account-connections.js';
import type { WebhookDeliveryStore } from './ports.js';

/**
 * Creates a durable webhook delivery store backed by the shared PostgreSQL pool.
 * The database package owns the connection and migration lifecycle.
 */
export function createPostgresWebhookDeliveryStore(
  connectionString?: string,
): WebhookDeliveryStore {
  return createWebhookDeliveryStore(connectionString);
}

export function createPostgresGitHubAccountConnectionStore(
  connectionString?: string,
): GitHubAccountConnectionStore {
  return createGitHubAccountConnectionStore(connectionString);
}

/** Close the shared PostgreSQL pool during graceful process shutdown. */
export const closeGitHubPersistence = closeDatabase;
