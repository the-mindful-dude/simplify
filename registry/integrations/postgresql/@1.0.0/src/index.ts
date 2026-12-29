import { Pool, type PoolConfig } from 'pg';

import type {
  ConversationMessage,
  ConversationStore,
} from '../lib/conversation-store';

interface ConversationRow {
  readonly id: string;
  readonly conversation_id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly created_at: Date | string;
}

export interface PostgresConversationStore extends ConversationStore {
  ensureSchema(): Promise<void>;
  close(): Promise<void>;
}

export function createPostgresConversationStore(
  config: PoolConfig,
): PostgresConversationStore {
  const pool = new Pool(config);

  return {
    async ensureSchema() {
      await pool.query([
        'CREATE TABLE IF NOT EXISTS simplify_conversation_messages (',
        '  conversation_id text NOT NULL,',
        '  id text NOT NULL,',
        "  role text NOT NULL CHECK (role IN ('user', 'assistant')),",
        '  content text NOT NULL,',
        '  created_at timestamptz NOT NULL,',
        '  PRIMARY KEY (conversation_id, id)',
        ')',
      ].join('\n'));
    },
    async listMessages(conversationId) {
      const result = await pool.query<ConversationRow>(
        'SELECT id, conversation_id, role, content, created_at ' +
          'FROM simplify_conversation_messages ' +
          'WHERE conversation_id = $1 ORDER BY created_at ASC, id ASC',
        [conversationId],
      );

      return result.rows.map((row): ConversationMessage => ({
        id: row.id,
        conversationId: row.conversation_id,
        role: row.role,
        content: row.content,
        createdAt: new Date(row.created_at).toISOString(),
      }));
    },
    async appendMessage(message) {
      await pool.query(
        'INSERT INTO simplify_conversation_messages ' +
          '(conversation_id, id, role, content, created_at) ' +
          'VALUES ($1, $2, $3, $4, $5) ON CONFLICT (conversation_id, id) DO NOTHING',
        [
          message.conversationId,
          message.id,
          message.role,
          message.content,
          message.createdAt,
        ],
      );
    },
    async close() {
      await pool.end();
    },
  };
}
