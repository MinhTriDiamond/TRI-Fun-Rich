// Cloudflare Pages Function: GET /api/agent/health
// TRI-AUD-002 (GATE 2, 27/12/2026): UI ONLY release. This endpoint is
// hard-locked in code, independent of environment variables. It reports
// only the UI ONLY state and a zero budget; it imports no agent runtime,
// model gateway, store or connector, and exposes no configuration.
// Research code under src/agent is preserved untouched for a future
// backend round approved separately by Tri.

export async function onRequestGet(): Promise<Response> {
  return Response.json({
    ok: true,
    service: "tri-ui-only",
    company: "TRI",
    agent: "TRI - Triumph",
    status: "UI_ONLY",
    statusVi: "Chỉ giao diện - chưa đấu nối phía sau",
    enabled: false,
    runtime: "not-connected",
    dailyBudgetCapUsd: 0,
    monthlyBudgetCapUsd: 0,
    timeUtc: new Date().toISOString(),
  });
}

export async function onRequest(context: {
  request: Request;
}): Promise<Response> {
  if (context.request.method !== "GET") {
    return Response.json(
      { ok: false, status: "UI_ONLY", error: "Chi ho tro GET." },
      { status: 405 },
    );
  }
  return onRequestGet();
}
