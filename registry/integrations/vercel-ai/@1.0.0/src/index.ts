import { streamText } from 'ai';

export type VercelAIModel = Parameters<typeof streamText>[0]['model'];

export interface VercelAIResponderOptions {
  readonly model: VercelAIModel;
  readonly systemPrompt?: string;
  readonly temperature?: number;
}

export interface VercelAIMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export function createVercelAIResponder(options: VercelAIResponderOptions) {
  return async function* respond(
    messages: readonly VercelAIMessage[],
  ): AsyncIterable<string> {
    const result = streamText({
      model: options.model,
      messages: messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      ...(options.systemPrompt ? { system: options.systemPrompt } : {}),
      ...(options.temperature !== undefined
        ? { temperature: options.temperature }
        : {}),
    });

    for await (const chunk of result.textStream) {
      yield chunk;
    }
  };
}
