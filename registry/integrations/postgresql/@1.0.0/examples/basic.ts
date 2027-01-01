import { createPostgresConversationStore } from '../src';

const store = createPostgresConversationStore({
  connectionString: process.env.DATABASE_URL,
});

await store.ensureSchema();

// Inject store into createChatController from an authenticated server handler.
await store.close();
