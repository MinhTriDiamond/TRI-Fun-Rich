// Cloudflare Pages Function: POST /api/chat
// TRI Brain Layer 2A Integration (28/12/2026): ONE unified execution
// path - Real Auth JWT -> Policy -> Durable Idempotency -> Model
// Router -> Durable Cost Governor -> Emergency Stop recheck ->
// Provider Adapter (System Instructions v4 server-side) -> SSE ->
// Usage Settlement -> Durable Audit + external checkpoint.
// Fake provider and model budget 0 USD in this round. Production
// tri.fun.rich stays UI ONLY: no Preview bindings, no Access config,
// no Durable Object binding, and the environment guard refuses it.
// Agent Run and MCP stay hard-locked 503.

import {
  IntegratedTriGateway,
  type IntegratedGatewayDeps,
} from "../../src/brain/integration";
import {
  DurableStateClient,
  createMuseSparkAdapter,
  type DurableObjectStub,
} from "../../src/brain/layer2a";
import { createFakeProvider } from "../../src/brain/provider";
import {
  FAKE_ONLY_CAPABILITIES,
  type CapabilityFacts,
} from "../../src/brain/admin-control";

export interface ChatEnv {
  TRI_BRAIN_ENVIRONMENT?: string;
  TRI_BRAIN_DEPLOYMENT?: string;
  TRI_BRAIN_CHAT_TIMEOUT_MS?: string;
  TRI_ACCESS_TEAM_DOMAIN?: string;
  TRI_ACCESS_AUDIENCE?: string;
  TRI_ACCESS_ALLOWED_EMAILS?: string;
  TRI_BRAIN_INTERNAL_TOKEN?: string;
  TRI_AUDIT_CHECKPOINT_SECRET?: string;
  TRI_BRAIN_PROVIDER?: string;
  TRI_BRAIN_MODEL?: string;
  TRI_BRAIN_PRICE_MODEL?: string;
  // Durable Object namespace binding (not provisioned in this round).
  TRI_BRAIN_STATE?: {
    idFromName(name: string): unknown;
    get(id: unknown): DurableObjectStub;
  };
  // Separate checkpoint namespace binding (external to audit data).
  TRI_BRAIN_CHECKPOINT?: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string): Promise<void>;
  };
  // Real-provider approval gates. All absent in Layer 2A Integration.
  TRI_PROVIDER_APPROVED?: string;
  TRI_BUDGET_APPROVED?: string;
  TRI_SYSTEM_INSTRUCTIONS_APPROVED?: string;
  TRI_MODEL_API_KEY?: string;
  TRI_MODEL_ID?: string;
  TRI_MODEL_ENDPOINT?: string;
  TRI_AI_GATEWAY_URL?: string;
  TRI_AI_GATEWAY_AUTH_TOKEN?: string;
  TRI_ENDPOINT_ORIGIN_ALLOWLIST?: string;
  TRI_MODEL_ALLOWLIST?: string;
}

// Server-side capability facts. Admin toggles can never set these:
// configured = key/endpoint present server-side, approved = explicit
// approval flags from Tri. Absent flags keep real providers locked.
export function capabilityFactsFromEnv(env: ChatEnv): CapabilityFacts {
  const metaConfigured = Boolean(
    env.TRI_MODEL_API_KEY && env.TRI_MODEL_ID &&
    (env.TRI_MODEL_ENDPOINT || env.TRI_AI_GATEWAY_URL),
  );
  const metaApproved = env.TRI_PROVIDER_APPROVED === "true" &&
    env.TRI_BUDGET_APPROVED === "true" &&
    env.TRI_SYSTEM_INSTRUCTIONS_APPROVED === "true";
  return {
    providers: {
      ...FAKE_ONLY_CAPABILITIES.providers,
      "meta-model-api": { configured: metaConfigured, approved: metaApproved },
      "google-gemini": { configured: false, approved: false },
      openai: { configured: false, approved: false },
    },
    models: {
      ...FAKE_ONLY_CAPABILITIES.models,
      "meta-model-api/muse-spark-1.3": {
        configured: metaConfigured, approved: metaApproved,
      },
      "meta-model-api/muse-ember-1.1": { configured: false, approved: false },
      "meta-model-api/muse-wonder-1.0": { configured: false, approved: false },
      "google-gemini/gemini-specialist": { configured: false, approved: false },
      "openai/openai-specialist": { configured: false, approved: false },
    },
  };
}

function gatewayFromEnv(env: ChatEnv): IntegratedTriGateway | null {
  if (!env.TRI_BRAIN_STATE || !env.TRI_BRAIN_INTERNAL_TOKEN) return null;
  if (!env.TRI_ACCESS_TEAM_DOMAIN || !env.TRI_ACCESS_AUDIENCE ||
      !env.TRI_ACCESS_ALLOWED_EMAILS) return null;
  const stub = env.TRI_BRAIN_STATE.get(
    env.TRI_BRAIN_STATE.idFromName("tri-brain-pilot-authority"),
  );
  const authority = new DurableStateClient(stub, env.TRI_BRAIN_INTERNAL_TOKEN);
  const providerName = env.TRI_BRAIN_PROVIDER ?? "fake";
  const checkpointStore = env.TRI_BRAIN_CHECKPOINT
    ? {
        async get() {
          const raw = await env.TRI_BRAIN_CHECKPOINT!.get("audit-checkpoint");
          return raw ? JSON.parse(raw) : null;
        },
        async put(checkpoint: unknown) {
          await env.TRI_BRAIN_CHECKPOINT!.put(
            "audit-checkpoint", JSON.stringify(checkpoint),
          );
        },
      }
    : undefined;

  const common = {
    authority,
    controlFacts: capabilityFactsFromEnv(env),
    accessConfig: {
      teamDomain: env.TRI_ACCESS_TEAM_DOMAIN,
      audience: env.TRI_ACCESS_AUDIENCE,
      allowedEmails: env.TRI_ACCESS_ALLOWED_EMAILS.split(",")
        .map((e) => e.trim().toLowerCase()).filter(Boolean),
    },
    jwksCache: { current: null },
    checkpointSecret: env.TRI_AUDIT_CHECKPOINT_SECRET,
    checkpointStore,
    timeoutMs: Number(env.TRI_BRAIN_CHAT_TIMEOUT_MS) || undefined,
  };

  if (providerName === "fake") {
    return new IntegratedTriGateway({
      ...common,
      provider: createFakeProvider(),
      providers: { "fake/fake": createFakeProvider() },
      route: { provider: "fake", model: "fake", priceModel: "mock" },
    });
  }
  if (providerName === "meta-model-api") {
    const adapter = createMuseSparkAdapter({
      enabled: true,
      providerApproved: env.TRI_PROVIDER_APPROVED === "true",
      budgetApproved: env.TRI_BUDGET_APPROVED === "true",
      systemInstructionsApproved:
        env.TRI_SYSTEM_INSTRUCTIONS_APPROVED === "true",
      apiKey: env.TRI_MODEL_API_KEY,
      modelId: env.TRI_MODEL_ID,
      endpoint: env.TRI_MODEL_ENDPOINT,
      gatewayUrl: env.TRI_AI_GATEWAY_URL,
      gatewayAuthToken: env.TRI_AI_GATEWAY_AUTH_TOKEN,
      providerAllowlist: ["meta-model-api"],
      modelAllowlist: (env.TRI_MODEL_ALLOWLIST ?? "")
        .split(",").map((m) => m.trim()).filter(Boolean),
      endpointOriginAllowlist: (env.TRI_ENDPOINT_ORIGIN_ALLOWLIST ?? "")
        .split(",").map((o) => o.trim()).filter(Boolean),
      maxInputTokens: 8000,
      maxOutputTokens: 2000,
    });
    return new IntegratedTriGateway({
      ...common,
      provider: adapter,
      providers: {
        "fake/fake": createFakeProvider(),
        "meta-model-api/muse-spark-1.3": adapter,
      },
      route: {
        provider: "meta-model-api",
        model: "muse-spark-1.3",
        priceModel: "muse-spark-1.3",
      },
    });
  }
  return null;
}

export function createIntegratedChatHandler(
  deps: IntegratedGatewayDeps,
  env: ChatEnv = {},
): (request: Request) => Promise<Response> {
  const gateway = new IntegratedTriGateway(deps);
  return (request) => serveChat(gateway, request, env);
}

async function serveChat(
  gateway: IntegratedTriGateway,
  request: Request,
  env: ChatEnv,
): Promise<Response> {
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
      context: typeof payload.context === "string" ? payload.context : "",
      action: typeof payload.action === "string" ? payload.action : "chat",
      model: typeof payload.model === "string" ? payload.model : undefined,
      idempotencyKey:
        request.headers.get("idempotency-key") ??
        String(payload.idempotencyKey ?? ""),
      // endpoint/systemInstructions in payload are ignored by design.
    },
    request.signal,
    {
      environment: env.TRI_BRAIN_ENVIRONMENT,
      deployment: env.TRI_BRAIN_DEPLOYMENT,
    },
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
          // Client disconnected; gateway cancel handles cleanup.
        }
      };
      send("meta", {
        requestId: result.requestId,
        layer: "layer-2a-integration",
        state: "processing",
      });
      let failed = false;
      try {
        for await (const chunk of stream) {
          send("delta", { text: chunk, state: "responding" });
        }
      } catch {
        failed = true;
      }
      const state = result.getState?.();
      const usage = result.getUsage?.();
      const settlement = state?.settlement ?? "PENDING_RECONCILIATION";
      if (!failed && state?.request === "COMPLETED") {
        send("done", {
          requestId: result.requestId,
          state: "completed",
          usage: usage ?? null,
        });
      } else if (state?.request === "CANCELLED") {
        send("cancelled", { requestId: result.requestId, state: "stopped" });
      } else {
        send("error", {
          requestId: result.requestId,
          state: "error",
          reason: state?.request === "FAILED" ? "request-failed" : "provider-error",
        });
      }
      send("settlement", {
        requestId: result.requestId,
        settlement,
        usage: usage ?? null,
      });
      try {
        controller.close();
      } catch {
        // Already closed by disconnect.
      }
    },
    cancel() {
      result.cancel?.();
    },
  });
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store",
      "x-tri-brain-layer": "layer-2a-integration",
    },
  });
}

export async function handleChat(
  request: Request,
  env: ChatEnv = {},
): Promise<Response> {
  const gateway = gatewayFromEnv(env);
  if (!gateway) {
    // Fail closed: integrated bindings are not provisioned in this
    // round, and production must never carry them in Layer 2A.
    return Response.json(
      {
        ok: false,
        status: "DENIED",
        reason: "integrated-gateway-not-configured",
      },
      { status: 503 },
    );
  }
  return serveChat(gateway, request, env);
}

export async function onRequest(context: {
  request: Request;
  env?: ChatEnv;
}): Promise<Response> {
  return handleChat(context.request, context.env ?? {});
}
