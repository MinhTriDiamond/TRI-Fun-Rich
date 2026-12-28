// GET /api/chat/session - authenticated history bootstrap only.
// Returns an opaque per-user history partition; never calls AI and
// never returns identity details or conversation content.
import { handleChatSession, type ChatEnv } from "../chat";

export async function onRequest(context: {
  request: Request;
  env?: ChatEnv;
}): Promise<Response> {
  return handleChatSession(context.request, context.env ?? {});
}
