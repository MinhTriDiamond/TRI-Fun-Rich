// Cloudflare Pages Function: POST /api/mcp
// TRI-AUD-002 (GATE 2, 27/12/2026): UI ONLY release. Hard-locked in code:
// always returns NOT CONNECTED, independent of LUMIEL_MCP_ENABLED, any API
// key or request body. No MCP handler or tool is imported or executed.
// Research code under src/agent is preserved untouched for a future
// backend round approved separately by Tri.

export interface McpEnv {
  [key: string]: string | undefined;
}

function locked(): Response {
  return Response.json(
    {
      ok: false,
      status: "NOT_CONNECTED",
      statusVi: "Chưa đấu nối - bản UI ONLY không mở MCP",
      error: "MCP cua TRI - Triumph chua duoc dau noi trong ban UI ONLY.",
    },
    { status: 503 },
  );
}

export async function handleMcpHttp(
  _request: Request,
  _env: McpEnv,
): Promise<Response> {
  return locked();
}

export async function onRequestPost(): Promise<Response> {
  return locked();
}

export async function onRequest(context: {
  request: Request;
}): Promise<Response> {
  if (context.request.method !== "POST") {
    return Response.json(
      { ok: false, status: "NOT_CONNECTED", error: "Chi ho tro POST." },
      { status: 405 },
    );
  }
  return locked();
}
