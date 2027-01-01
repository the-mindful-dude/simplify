export type ConversationRole = 'user' | 'assistant';

export interface ConversationMessage {
  readonly id: string;
  readonly conversationId: string;
  readonly role: ConversationRole;
  readonly content: string;
  readonly createdAt: string;
}

export interface ConversationStore {
  listMessages(conversationId: string): Promise<readonly ConversationMessage[]>;
  appendMessage(message: ConversationMessage): Promise<void>;
}
