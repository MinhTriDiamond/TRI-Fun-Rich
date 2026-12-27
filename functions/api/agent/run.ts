// Cloudflare Pages Function: POST /api/agent/run
// TRI-AUD-002 (GATE 2, 27/12/2026): UI ONLY release. Hard-locked in code:
// always returns NOT CONNECTED, independent of AGENT_API_ENABLED or any
// other environment variable, token or request body. No agent runtime,
// model gateway, store or connector is imported or executed.
// Research code under src/agent is preserved untouched for a future
// backend round approved separately by Tri.

export interface AgentRunEnv {
  [key: string]: string | undefined;
}

function locked(): Response {
  return Response.json(
    {
      ok: false,
      status: "NOT_CONNECTED",
      statusVi: "Chưa đấu nối - bản UI ONLY không thực thi nhiệm vụ",
      error:
        "TRI - Triumph Agent API chua duoc dau noi trong ban UI ONLY.",
    },
    { status: 503 },
  );
}

export async function handleAgentRun(
  _request: Request,
  _env: AgentRunEnv,
  _fetchFn?: unknown,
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
