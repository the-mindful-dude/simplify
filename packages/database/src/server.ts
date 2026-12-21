import { closeDatabase, getDatabase, createDatabase } from './client.js';
import { createPostgresOrganizationStore } from './organization-store.js';
import { createPostgresGitHubAccountConnectionStore } from './github-account-store.js';
import { createPostgresWebhookDeliveryStore } from './webhook-delivery-store.js';

export { closeDatabase, createDatabase, getDatabase };

export function createOrganizationStore(connectionString?: string) {
  return createPostgresOrganizationStore(getDatabase(connectionString).db);
}

export function createGitHubAccountConnectionStore(connectionString?: string) {
  return createPostgresGitHubAccountConnectionStore(getDatabase(connectionString).db);
}

export function createWebhookDeliveryStore(connectionString?: string) {
  return createPostgresWebhookDeliveryStore(getDatabase(connectionString).db);
}
