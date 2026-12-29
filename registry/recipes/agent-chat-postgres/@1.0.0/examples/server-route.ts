import {
  createChatController,
  createPostgresConversationStore,
  createVercelAIResponder,
  type VercelAIModel,
} from '../src';

declare const model: VercelAIModel;
declare function requireAuthenticatedConversation(
  request: Request,
  conversationId: string,
): Promise<void>;

const store = createPostgresConversationStore({
  connectionString: process.env.DATABASE_URL,
});
const responder = createVercelAIResponder({ model });

export async function POST(request: Request) {
  const body = (await request.json()) as {
    conversationId: string;
    content: string;
  };
  await requireAuthenticatedConversation(request, body.conversationId);

  const controller = createChatController({
    conversationId: body.conversationId,
    store,
    responder,
  });
  const messages = await controller.sendMessage(body.content);
  return Response.json({ messages });
}
