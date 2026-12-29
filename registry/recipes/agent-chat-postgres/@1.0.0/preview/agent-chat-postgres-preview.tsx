import { AgentChat } from '../src/agent-chat-postgres';

const messages = [
  {
    id: 'user-1',
    role: 'user' as const,
    content: 'What changed in the latest release?',
  },
  {
    id: 'assistant-1',
    role: 'assistant' as const,
    content:
      'The release adds durable conversation history and a provider adapter.',
  },
];

export default function AgentChatPostgresPreview() {
  return (
    <AgentChat
      messages={messages}
      onSend={async () => undefined}
      title="Agent Chat Postgres"
    />
  );
}
