import { useState } from 'react';

import { AgentChat, type AgentChatMessage } from '../src/agent-chat-postgres';

export function AgentChatPostgresExample() {
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>();

  async function sendMessage(content: string) {
    setIsLoading(true);
    setError(undefined);
    try {
      const response = await fetch('/api/agent-chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) throw new Error('The conversation request failed.');
      const result = (await response.json()) as { messages: AgentChatMessage[] };
      setMessages(result.messages);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'The conversation request failed.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AgentChat
      messages={messages}
      onSend={sendMessage}
      isLoading={isLoading}
      error={error}
    />
  );
}
