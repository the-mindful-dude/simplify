import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

import * as schema from './schema.js';

export type Database = PostgresJsDatabase<typeof schema>;

export interface DatabaseHandle {
  readonly client: ReturnType<typeof postgres>;
  readonly db: Database;
  readonly connectionString: string;
}

export function createDatabase(connectionString = process.env.DATABASE_URL ?? ''): DatabaseHandle {
  if (!connectionString.trim()) {
    throw new Error('DATABASE_URL is required to create a PostgreSQL connection.');
  }

  const client = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => undefined,
  });

  return {
    client,
    db: drizzle(client, { schema }),
    connectionString,
  };
}

let sharedHandle: DatabaseHandle | undefined;

export function getDatabase(connectionString?: string): DatabaseHandle {
  const resolved = connectionString ?? process.env.DATABASE_URL ?? '';
  if (!resolved.trim()) {
    throw new Error('DATABASE_URL is required for persistent Simplify services.');
  }

  if (sharedHandle && sharedHandle.connectionString !== resolved) {
    throw new Error('The shared database connection is already initialized with another URL.');
  }

  sharedHandle ??= createDatabase(resolved);
  return sharedHandle;
}

export async function closeDatabase(): Promise<void> {
  const handle = sharedHandle;
  sharedHandle = undefined;
  if (handle) {
    await handle.client.end({ timeout: 5 });
  }
}
