import { and, eq, lte, or } from 'drizzle-orm';

import type { Database } from './client.js';
import { webhookDeliveries } from './schema.js';

export interface DurableWebhookDeliveryRecord {
  readonly deliveryId: string;
  readonly event: string;
  readonly receivedAt: string;
  readonly status: 'processing' | 'processed' | 'failed';
  readonly error?: string;
}

export interface DurableWebhookDeliveryStore {
  record(record: DurableWebhookDeliveryRecord): Promise<void>;
  claim(record: DurableWebhookDeliveryRecord): Promise<boolean>;
}

export function createPostgresWebhookDeliveryStore(
  database: Database,
): DurableWebhookDeliveryStore {
  return {
    async record(record) {
      const claimedAt = new Date(record.receivedAt);
      await database
        .update(webhookDeliveries)
        .set({
          status: record.status,
          error: record.error ?? null,
          processedAt: record.status === 'processing' ? null : new Date(),
        })
        .where(
          and(
            eq(webhookDeliveries.deliveryId, record.deliveryId),
            eq(webhookDeliveries.claimedAt, claimedAt),
          ),
        );
    },

    async claim(record) {
      const claimedAt = new Date(record.receivedAt);
      const inserted = await database
        .insert(webhookDeliveries)
        .values({
          deliveryId: record.deliveryId,
          event: record.event,
          receivedAt: claimedAt,
          claimedAt,
          status: 'processing',
          error: null,
          processedAt: null,
        })
        .onConflictDoUpdate({
          target: webhookDeliveries.deliveryId,
          set: {
            event: record.event,
            receivedAt: claimedAt,
            claimedAt,
            status: 'processing',
            error: null,
            processedAt: null,
          },
          setWhere: or(
            eq(webhookDeliveries.status, 'failed'),
            and(
              eq(webhookDeliveries.status, 'processing'),
              lte(
                webhookDeliveries.claimedAt,
                new Date(claimedAt.getTime() - 5 * 60 * 1000),
              ),
            ),
          )!,
        })
        .returning({ deliveryId: webhookDeliveries.deliveryId });

      return inserted.length === 1;
    },
  };
}
