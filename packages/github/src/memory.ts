import type {
  RepositoryLink,
  RepositoryLinkStore,
  WebhookDeliveryRecord,
  WebhookDeliveryStore,
} from './ports.js';

export class InMemoryRepositoryLinkStore implements RepositoryLinkStore {
  private readonly links = new Map<string, RepositoryLink>();

  async findByRepositoryId(repositoryId: string): Promise<RepositoryLink | undefined> {
    return this.links.get(repositoryId);
  }

  async findByLibraryId(libraryId: string): Promise<RepositoryLink | undefined> {
    return [...this.links.values()].find((link) => link.libraryId === libraryId);
  }

  async list(): Promise<readonly RepositoryLink[]> {
    return [...this.links.values()];
  }

  async save(link: RepositoryLink): Promise<void> {
    this.links.set(link.repositoryId, link);
  }

  async delete(repositoryId: string): Promise<void> {
    this.links.delete(repositoryId);
  }
}

const WEBHOOK_PROCESSING_LEASE_MS = 5 * 60 * 1000;

export class InMemoryWebhookDeliveryStore implements WebhookDeliveryStore {
  private readonly deliveries = new Map<string, WebhookDeliveryRecord>();

  async record(record: WebhookDeliveryRecord): Promise<void> {
    this.deliveries.set(record.deliveryId, record);
  }

  /** Test helper for inspecting a finalized delivery; not part of the port. */
  async get(deliveryId: string): Promise<WebhookDeliveryRecord | undefined> {
    return this.deliveries.get(deliveryId);
  }

  async claim(record: WebhookDeliveryRecord): Promise<boolean> {
    // No await between the check and the write: within a single event-loop
    // turn no other caller can interleave, so only one claimant can win.
    const existing = this.deliveries.get(record.deliveryId);
    if (existing?.status === 'processed') return false;
    if (existing?.status === 'processing') {
      const claimedAt = Date.parse(existing.receivedAt);
      const now = Date.parse(record.receivedAt);
      if (
        Number.isFinite(claimedAt) &&
        Number.isFinite(now) &&
        now - claimedAt < WEBHOOK_PROCESSING_LEASE_MS
      ) {
        return false;
      }
    }
    this.deliveries.set(record.deliveryId, record);
    return true;
  }
}
