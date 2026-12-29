import { useState, type FormEvent } from 'react';

import { Button } from '../ui/button';
import { Input } from '../ui/input';

import './agent-chat.css';

export interface AgentChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface AgentChatProps {
  readonly messages: readonly AgentChatMessage[];
  readonly onSend: (content: string) => Promise<void>;
  readonly isLoading?: boolean;
  readonly error?: string;
  readonly title?: string;
}

export function AgentChat({
  messages,
  onSend,
  isLoading = false,
  error,
  title = 'Assistant',
}: AgentChatProps) {
  const [draft, setDraft] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || isLoading) return;

    try {
      await onSend(content);
      setDraft('');
    } catch {
      // The owning application supplies the visible error state.
    }
  }

  return (
    <section className="sd-agent-chat" aria-label={title}>
      <header className="sd-agent-chat__header">
        <h2>{title}</h2>
        <span>{isLoading ? 'Responding' : 'Ready'}</span>
      </header>
      <ol
        className="sd-agent-chat__messages"
        aria-live="polite"
        aria-relevant="additions text"
      >
        {messages.map((message) => (
          <li
            className={'sd-agent-chat__message sd-agent-chat__message--' + message.role}
            key={message.id}
          >
            <span>{message.role === 'user' ? 'You' : 'Assistant'}</span>
            <p>{message.content}</p>
          </li>
        ))}
      </ol>
      {error ? (
        <p className="sd-agent-chat__error" role="alert">
          {error}
        </p>
      ) : null}
      <form className="sd-agent-chat__composer" onSubmit={handleSubmit}>
        <Input
          aria-label="Message"
          autoComplete="off"
          disabled={isLoading}
          onChange={(event) => setDraft(event.currentTarget.value)}
          placeholder="Write a message..."
          value={draft}
        />
        <Button disabled={isLoading || draft.trim().length === 0} type="submit">
          Send
        </Button>
      </form>
    </section>
  );
}
