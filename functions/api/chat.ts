// Cloudflare Pages Function: POST /api/chat
// TRI Brain Layer 1.1 Gateway Hardening (28/12/2026).
// Separate chat endpoint, Mock Provider only, Preview isolation:
// hostname + deployment binding + environment binding must agree,
// signed Preview test token required, budget 0 USD.
// Production tri.fun.rich stays UI ONLY and must never carry the
// Preview bindings below. Agent Run and MCP stay hard-locked 503.
// SSE events stay in sync with gateway state (BRAIN-FIND-006):
// meta, delta, then exactly one of done / cancelled / error,
// each followed by a settlement event. A cancelled request never
// emits a successful done.

import {
  TriIntelligenceGateway,
  type GatewayContext,
} from "../../src/brain/gateway";

export interface ChatEnv {
  TRI_BRAIN_ENVIRONMENT?: string;
  TRI_BRAIN_DEPLOYMENT?: string;
  TRI_PREVIEW_TEST_AUTH_SECRET?: string;
  TRI_BRAIN_CHAT_TIMEOUT_MS?: string;
}

const gateway = new TriIntelligenceGateway();

function contextFromEnv(env: ChatEnv): GatewayContext {
  const timeout = Number(env.TRI_BRAIN_CHAT_TIMEOUT_MS);
  return {
    environment: env.TRI_BRAIN_ENVIRONMENT,
    deployment: env.TRI_BRAIN_DEPLOYMENT,
    authSecret: env.TRI_PREVIEW_TEST_AUTH_SECRET,
    timeoutMs: Number.isFinite(timeout) && timeout > 0 ? timeout : undefined,
  };
}

export function createChatHandler(
  gw: TriIntelligenceGateway,
  env: ChatEnv = {},
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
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
    const result = await gw.handleChat(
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
      contextFromEnv(env),
    );

    if (!result.stream) {
      return Response.json(result.body ?? { ok: false }, { status: result.status });
    }

    const encoder = new TextEncoder();
    const stream = result.stream;
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: string, data: unknown) => {
          try {
            controller.enqueue(
              encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
            );
          } catch {
            // Client already disconnected; gateway cancel handles cleanup.
          }
        };
        send("meta", {
          requestId: result.requestId,
          mock: true,
          layer: "layer-1.1-mock-preview-hardening",
          budgetUsd: 0,
          note: "Kiểm thử Mock trên Preview cách ly, không phải TRI thật.",
        });
        let failed = false;
        try {
          for await (const chunk of stream) send("delta", { text: chunk });
        } catch {
          failed = true;
        }
        const state = result.getState?.();
        const settlement = state?.settlement ?? "PENDING_RECONCILIATION";
        if (!failed && state?.request === "COMPLETED") {
          send("done", { requestId: result.requestId, actualUsd: 0 });
        } else if (state?.request === "CANCELLED") {
          send("cancelled", { requestId: result.requestId });
        } else {
          send("error", {
            requestId: result.requestId,
            reason: state?.request === "FAILED" ? "request-failed" : "provider-error",
          });
        }
        send("settlement", { requestId: result.requestId, settlement });
        try {
          controller.close();
        } catch {
          // Already closed by disconnect.
        }
      },
      cancel() {
        // Browser disconnect: abort provider work and free the slot.
        result.cancel?.();
      },
    });
    return new Response(body, {
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store",
        "x-tri-mock": "layer-1.1-preview-only",
      },
    });
  };
}

export async function handleChat(
  request: Request,
  env: ChatEnv = {},
): Promise<Response> {
  return createChatHandler(gateway, env)(request);
}

export async function onRequest(context: {
  request: Request;
  env?: ChatEnv;
}): Promise<Response> {
  return handleChat(context.request, context.env ?? {});
}
