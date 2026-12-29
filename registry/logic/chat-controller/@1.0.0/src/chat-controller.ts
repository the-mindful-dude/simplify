import type {
  ConversationMessage,
  ConversationStore,
} from './conversation-store';

export type ChatResponder = (
  messages: readonly ConversationMessage[],
) => AsyncIterable<string>;

export interface CreateChatControllerOptions {
  readonly conversationId: string;
  readonly store: ConversationStore;
  readonly responder: ChatResponder;
  readonly createId?: () => string;
  readonly now?: () => Date;
}

export interface ChatController {
  getMessages(): Promise<readonly ConversationMessage[]>;
  sendMessage(content: string): Promise<readonly ConversationMessage[]>;
}

export function createChatController(
  options: CreateChatControllerOptions,
): ChatController {
  let sending = false;
  const createId = options.createId ?? (() => crypto.randomUUID());
  const now = options.now ?? (() => new Date());

  async function getMessages(): Promise<readonly ConversationMessage[]> {
    return options.store.listMessages(options.conversationId);
  }

  async function sendMessage(
    content: string,
  ): Promise<readonly ConversationMessage[]> {
    const normalized = content.trim();
    if (!normalized) {
      throw new Error('A message cannot be empty.');
    }
    if (sending) {
      throw new Error('A response is already being generated for this controller.');
    }

    sending = true;
    try {
      const userMessage: ConversationMessage = {
        id: createId(),
        conversationId: options.conversationId,
        role: 'user',
        content: normalized,
        createdAt: now().toISOString(),
      };
      await options.store.appendMessage(userMessage);

      const history = await options.store.listMessages(options.conversationId);
      let response = '';
      for await (const chunk of options.responder(history)) {
        response += chunk;
      }
      if (!response.trim()) {
        throw new Error('The model provider returned an empty response.');
      }

      const assistantMessage: ConversationMessage = {
        id: createId(),
        conversationId: options.conversationId,
        role: 'assistant',
        content: response,
        createdAt: now().toISOString(),
      };
      await options.store.appendMessage(assistantMessage);
      return options.store.listMessages(options.conversationId);
    } finally {
      sending = false;
    }
  }

  return { getMessages, sendMessage };
}
