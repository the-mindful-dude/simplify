import type { ConversationMessage, ConversationStore } from '../src/conversation-store';

export function createInMemoryConversationStore(): ConversationStore {
  const conversations = new Map<string, ConversationMessage[]>();

  return {
    async listMessages(conversationId) {
      return [...(conversations.get(conversationId) ?? [])];
    },
    async appendMessage(message) {
      const current = conversations.get(message.conversationId) ?? [];
      if (!current.some((item) => item.id === message.id)) {
        conversations.set(message.conversationId, [...current, message]);
      }
    },
  };
}
