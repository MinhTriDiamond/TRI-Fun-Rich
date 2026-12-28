// Cloudflare Pages Function: POST /api/chat
// TRI Brain Layer 1 (28/12/2026, Tri approved Layer 0+1, budget 0 USD).
// Separate chat endpoint, Mock Provider only, Preview hostnames only.
// Production tri.fun.rich stays UI ONLY: gateway refuses non-Preview
// hostnames in code, independent of environment variables.
// Agent Run (/api/agent/run) and MCP (/api/mcp) stay hard-locked 503.

import { TriIntelligenceGateway } from "../../src/brain/gateway";

const gateway = new TriIntelligenceGateway();

export async function handleChat(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return Response.json(
      { ok: false, status: "DENIED", reason: "method-not-allowed" },
      { status: 405 },
    );
  }
  let payload: Record<string, unknown>;
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json(
      { ok: false, status: "DENIED", reason: "invalid-json" },
      { status: 400 },
    );
  }
  const hostname = new URL(request.url).hostname;
  const result = await gateway.handleChat(
    hostname,
    request.headers,
    {
      message: String(payload.message ?? ""),
      action: typeof payload.action === "string" ? payload.action : "chat",
      model: typeof payload.model === "string" ? payload.model : "mock",
      idempotencyKey:
        request.headers.get("idempotency-key") ??
        String(payload.idempotencyKey ?? ""),
    },
    request.signal,
  );

  if (!result.stream) {
    return Response.json(result.body ?? { ok: false }, { status: result.status });
  }

  const encoder = new TextEncoder();
  const stream = result.stream;
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      send("meta", {
        requestId: result.requestId,
        mock: true,
        layer: "layer-1-mock-preview",
        budgetUsd: 0,
        note: "Kiem thu Mock tren Preview cach ly, khong phai TRI that.",
      });
      try {
        for await (const chunk of stream) send("delta", { text: chunk });
        send("done", { requestId: result.requestId, actualUsd: 0 });
      } catch {
        send("error", { requestId: result.requestId, reason: "provider-error" });
      }
      controller.close();
    },
  });
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-tri-mock": "layer-1-preview-only",
    },
  });
}

export async function onRequest(context: { request: Request }): Promise<Response> {
  return handleChat(context.request);
}
