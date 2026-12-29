import { createChatController } from '../src/chat-controller';
import type { ConversationStore } from '../../../conversation-state-management/@1.0.0/src/conversation-store';

declare const store: ConversationStore;
declare const responder: (
  messages: readonly { role: 'user' | 'assistant'; content: string }[],
) => AsyncIterable<string>;

const controller = createChatController({
  conversationId: 'conversation-123',
  store,
  responder,
});

export async function submitMessage(content: string) {
  return controller.sendMessage(content);
}
