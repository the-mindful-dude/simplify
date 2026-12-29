import { AgentChat } from '../src/agent-chat';

const messages = [
  {
    id: '1',
    role: 'user' as const,
    content: 'Summarize the latest project activity.',
  },
  {
    id: '2',
    role: 'assistant' as const,
    content: 'Three tasks were completed and one review is still pending.',
  },
];

export default function AgentChatPreview() {
  return (
    <AgentChat
      messages={messages}
      onSend={async () => undefined}
      title="Project assistant"
    />
  );
}
