import { createVercelAIResponder, type VercelAIModel } from '../src';

declare const model: VercelAIModel;

export const responder = createVercelAIResponder({
  model,
  systemPrompt: 'You are a concise application assistant.',
});
