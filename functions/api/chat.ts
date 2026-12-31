// Cloudflare Pages Function: POST /api/chat
// TRI Brain Layer 2A Integration (28/12/2026): ONE unified execution
// path - Real Auth JWT -> Policy -> Durable Idempotency -> Model
// Router -> Durable Cost Governor -> Emergency Stop recheck ->
// Provider Adapter (System Instructions v4 server-side) -> SSE ->
// Usage Settlement -> Durable Audit + external checkpoint.
// Simulation remains the deployed Preview state until Tri pastes
// server secrets and confirms the one-touch Layer 2B activation.
// Production uses separate Access, Durable namespaces, gateway and
// secrets. Preview bindings/secrets are never copied to production;
// hostname, environment and deployment must match exactly.
// Agent Run and MCP stay hard-locked 503.

import {
  IntegratedTriGateway,
  type IntegratedGatewayDeps,
} from "../../src/brain/integration";
import {
  DurableStateClient,
  createMuseSparkAdapter,
  verifySystemInstructionsApproval,
  type DurableObjectStub,
  type SystemInstructionsApproval,
} from "../../src/brain/layer2a";
import {
  createAngelAiProvider,
  createCloudflareByokProvider,
  classifyFinishReason,
  createSimulationProvider,
} from "../../src/brain/provider";
import {
  LAYER2B_PACKAGE,
  PROVIDER_PACKAGE,
  SIMULATION_ONLY_CAPABILITIES,
  isLayer2BControl,
  isProviderPackageRoutingControl,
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
  TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED?: string;
  TRI_BRAIN_PROVIDER?: string;
  TRI_BRAIN_MODEL?: string;
  TRI_BRAIN_PRICE_MODEL?: string;
  // Durable Object namespace binding (not provisioned in this round).
  TRI_BRAIN_STATE?: {
    idFromName(name: string): unknown;
    get(id: unknown): DurableObjectStub;
  };
  // Separate checkpoint Durable Object namespace (external to audit).
  TRI_BRAIN_CHECKPOINT?: {
    idFromName(name: string): unknown;
    get(id: unknown): DurableObjectStub;
  };
  TRI_ANGEL_AI_KNOWLEDGE_ENABLED?: string;
  TRI_ANGEL_AI_API_KEY?: string;
  TRI_ANGEL_AI_DAILY_LIMIT?: string;
  TRI_ANGEL_AI_MONTHLY_LIMIT?: string;
  TRI_DAILY_BUDGET_USD?: string;
  TRI_MONTHLY_BUDGET_USD?: string;
  TRI_MODEL_API_KEY?: string;
  TRI_MODEL_ID?: string;
  TRI_MODEL_ENDPOINT?: string;
  TRI_AI_GATEWAY_URL?: string;
  TRI_AI_GATEWAY_AUTH_TOKEN?: string;
  TRI_ENDPOINT_ORIGIN_ALLOWLIST?: string;
  TRI_MODEL_ALLOWLIST?: string;
  TRI_AI_GATEWAY_BASE_URL?: string;
  TRI_PROVIDER_MODEL_ALLOWLIST?: string;
  TRI_PROVIDER_DAILY_BUDGET_USD?: string;
  TRI_PROVIDER_MONTHLY_BUDGET_USD?: string;
}

export function brainEnvironment(env: ChatEnv): "preview" | "production" | null {
  return env.TRI_BRAIN_ENVIRONMENT === "preview" ||
    env.TRI_BRAIN_ENVIRONMENT === "production"
    ? env.TRI_BRAIN_ENVIRONMENT : null;
}
export function gatewaySlugForEnvironment(env: ChatEnv): string | null {
  const environment = brainEnvironment(env);
  return environment === "preview" ? "tri-brain-private-preview"
    : environment === "production" ? "tri-brain-production" : null;
}

// Server-side capability facts. Configured means exact server-only
// key, Gateway token, model and endpoint declarations are present.
// Approved comes only from the Durable Layer 2B approval bound to
// the exact budget currently in force; env JSON cannot grant it.
export interface Layer2BEnvReadiness {
  ready: boolean;
  blockers: string[];
  configured: boolean;
}
export function layer2bEnvReadiness(env: ChatEnv): Layer2BEnvReadiness {
  const blockers: string[] = [];
  if (env.TRI_BRAIN_ENVIRONMENT !== "preview") blockers.push("preview-only");
  if (env.TRI_BRAIN_PROVIDER !== LAYER2B_PACKAGE.provider) {
    blockers.push("provider-not-meta-model-api");
  }
  if (!env.TRI_MODEL_API_KEY) blockers.push("meta-key-missing");
  if (!env.TRI_AI_GATEWAY_AUTH_TOKEN) blockers.push("gateway-token-missing");
  if (env.TRI_MODEL_ID !== LAYER2B_PACKAGE.model) {
    blockers.push("model-id-mismatch");
  }
  const gatewayUrl = env.TRI_AI_GATEWAY_URL ?? "";
  if (!/^https:\/\/gateway\.ai\.cloudflare\.com\/v1\/[a-f0-9]{32}\/tri-brain-private-preview\/custom-meta-model-api\/v1\/chat\/completions$/.test(gatewayUrl)) {
    blockers.push("gateway-url-mismatch");
  }
  if (env.TRI_MODEL_ENDPOINT) blockers.push("direct-endpoint-not-approved");
  const modelAllowlist = (env.TRI_MODEL_ALLOWLIST ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
  if (modelAllowlist.length !== 1 ||
      modelAllowlist[0] !== LAYER2B_PACKAGE.model) {
    blockers.push("model-allowlist-mismatch");
  }
  const originAllowlist = (env.TRI_ENDPOINT_ORIGIN_ALLOWLIST ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
  if (originAllowlist.length !== 1 ||
      originAllowlist[0] !== "https://gateway.ai.cloudflare.com") {
    blockers.push("endpoint-allowlist-mismatch");
  }
  if (Number(env.TRI_DAILY_BUDGET_USD) !== LAYER2B_PACKAGE.dailyCapUsd ||
      Number(env.TRI_MONTHLY_BUDGET_USD) !== LAYER2B_PACKAGE.monthlyCapUsd) {
    blockers.push("budget-declaration-mismatch");
  }
  if (env.TRI_ANGEL_AI_KNOWLEDGE_ENABLED === "true") {
    blockers.push("angel-ai-knowledge-hold");
  }
  const configured = Boolean(env.TRI_MODEL_API_KEY &&
    env.TRI_AI_GATEWAY_AUTH_TOKEN &&
    env.TRI_MODEL_ID === LAYER2B_PACKAGE.model && gatewayUrl);
  return { ready: blockers.length === 0, blockers, configured };
}

type DurableLayer2BStatus = Awaited<
  ReturnType<DurableStateClient["layer2bStatus"]>>;
export function layer2bApprovalValid(
  env: ChatEnv,
  status: DurableLayer2BStatus | null,
): boolean {
  if (!status || !layer2bEnvReadiness(env).ready) return false;
  return status.budget.dailyCapUsd === LAYER2B_PACKAGE.dailyCapUsd &&
    status.budget.monthlyCapUsd === LAYER2B_PACKAGE.monthlyCapUsd &&
    !status.budget.capBreached && isLayer2BControl(status.control) &&
    verifySystemInstructionsApproval(
      status.systemInstructionsApproval ?? undefined, {
        environment: "preview",
        provider: LAYER2B_PACKAGE.provider,
        model: LAYER2B_PACKAGE.model,
        dailyCapUsd: status.budget.dailyCapUsd,
        monthlyCapUsd: status.budget.monthlyCapUsd,
        budgetVersion: status.budget.budgetVersion,
        budgetApprovalId: status.budget.budgetApprovalId,
      });
}

export interface ProviderPackageEnvReadiness {
  ready: boolean;
  blockers: string[];
  configured: boolean;
}
// Exact declarations for the 30/12/2026 Private Preview package.
// Provider keys are not Pages env values: they stay in AI Gateway
// Provider Keys. Only the gateway Run token is a Pages Preview secret.
export function providerPackageEnvReadiness(
  env: ChatEnv,
): ProviderPackageEnvReadiness {
  const blockers: string[] = [];
  if (!brainEnvironment(env)) blockers.push("environment-invalid");
  // ANGEL AI is a separate route. Its key must not block activating
  // the independently configured Gemini/OpenAI/Muse package.
  if (!env.TRI_AI_GATEWAY_AUTH_TOKEN) blockers.push("gateway-token-missing");
  const base = env.TRI_AI_GATEWAY_BASE_URL ?? "";
  const gatewaySlug = gatewaySlugForEnvironment(env);
  const gatewayBaseOk = gatewaySlug !== null && new RegExp(
    `^https://gateway\\.ai\\.cloudflare\\.com/v1/[a-f0-9]{32}/${gatewaySlug}$`,
  ).test(base);
  if (!gatewayBaseOk) blockers.push("gateway-base-url-mismatch");
  const expectedModels = PROVIDER_PACKAGE.routes.map((route) => route.model);
  const allowlist = (env.TRI_PROVIDER_MODEL_ALLOWLIST ?? "")
    .split(",").map((value) => value.trim()).filter(Boolean);
  if (allowlist.length !== expectedModels.length ||
      expectedModels.some((model) => !allowlist.includes(model))) {
    blockers.push("provider-model-allowlist-mismatch");
  }
  if (Number(env.TRI_PROVIDER_DAILY_BUDGET_USD) !== PROVIDER_PACKAGE.dailyCapUsd ||
      Number(env.TRI_PROVIDER_MONTHLY_BUDGET_USD) !== PROVIDER_PACKAGE.monthlyCapUsd ||
      Number(env.TRI_DAILY_BUDGET_USD) !== PROVIDER_PACKAGE.totalDailyCapUsd ||
      Number(env.TRI_MONTHLY_BUDGET_USD) !== PROVIDER_PACKAGE.totalMonthlyCapUsd) {
    blockers.push("provider-budget-declaration-mismatch");
  }
  if (env.TRI_MODEL_API_KEY || env.TRI_MODEL_ENDPOINT) {
    blockers.push("direct-provider-key-or-endpoint-not-approved");
  }
  const configured = Boolean(env.TRI_AI_GATEWAY_AUTH_TOKEN && gatewayBaseOk);
  return { ready: blockers.length === 0, blockers, configured };
}

type DurableProviderPackageStatus = Awaited<
  ReturnType<DurableStateClient["providerPackageStatus"]>>;
export function providerPackageApprovalValid(
  env: ChatEnv,
  status: DurableProviderPackageStatus | null,
): boolean {
  if (!status || !providerPackageEnvReadiness(env).ready) return false;
  if (status.budget.dailyCapUsd !== PROVIDER_PACKAGE.totalDailyCapUsd ||
      status.budget.monthlyCapUsd !== PROVIDER_PACKAGE.totalMonthlyCapUsd ||
      status.budget.capBreached || !isProviderPackageRoutingControl(status.control)) {
    return false;
  }
  return PROVIDER_PACKAGE.routes.every((route) => {
    const budget = status.providerBudgets[route.provider];
    return budget?.dailyCapUsd === PROVIDER_PACKAGE.dailyCapUsd &&
      budget.monthlyCapUsd === PROVIDER_PACKAGE.monthlyCapUsd &&
      !budget.capBreached &&
      verifySystemInstructionsApproval(
        status.systemInstructionsApprovals[`${route.provider}/${route.model}`],
        {
          environment: brainEnvironment(env) ?? "",
          provider: route.provider,
          model: route.model,
          dailyCapUsd: PROVIDER_PACKAGE.dailyCapUsd,
          monthlyCapUsd: PROVIDER_PACKAGE.monthlyCapUsd,
          budgetVersion: status.budget.budgetVersion,
          budgetApprovalId: status.budget.budgetApprovalId,
        });
  });
}

export function angelQuotaCapsFromEnv(env: ChatEnv): {
  dailyCap: number; monthlyCap: number; valid: boolean;
} {
  const dailyCap = env.TRI_ANGEL_AI_DAILY_LIMIT === undefined
    ? 50 : Number(env.TRI_ANGEL_AI_DAILY_LIMIT);
  const monthlyCap = env.TRI_ANGEL_AI_MONTHLY_LIMIT === undefined
    ? 1000 : Number(env.TRI_ANGEL_AI_MONTHLY_LIMIT);
  const valid = Number.isInteger(dailyCap) && dailyCap >= 1 && dailyCap <= 50 &&
    Number.isInteger(monthlyCap) && monthlyCap >= dailyCap && monthlyCap <= 1000;
  return { dailyCap, monthlyCap, valid };
}
export function capabilityFactsFromEnv(
  env: ChatEnv,
  status: DurableLayer2BStatus | null = null,
  providerStatus: DurableProviderPackageStatus | null = null,
): CapabilityFacts {
  const readiness = layer2bEnvReadiness(env);
  const metaApproved = layer2bApprovalValid(env, status);
  const packageReadiness = providerPackageEnvReadiness(env);
  const packageApproved = providerPackageApprovalValid(env, providerStatus);
  const packageConfigured = packageReadiness.configured;
  const angelConfigured = brainEnvironment(env) !== null &&
    Boolean(env.TRI_ANGEL_AI_API_KEY?.trim());
  // Tri approved the Private Preview ANGEL route 28-29/12/2026 with
  // hard maximum quota 50/day and 1000/month. Lower env caps are
  // allowed; higher caps are invalid and never approved. Key presence
  // only makes ANGEL configured/approved as a capability: stored
  // Admin control still decides routing, and migration applies only
  // to positively identified legacy pre-approval config, never over
  // a deliberate new Admin Simulation choice. Production requires its
  // own ANGEL key and exact production environment binding.
  const angelApproved = angelConfigured && angelQuotaCapsFromEnv(env).valid;
  return {
    providers: {
      ...SIMULATION_ONLY_CAPABILITIES.providers,
      "angel-ai": { configured: angelConfigured, approved: angelApproved },
      "meta-model-api": {
        configured: readiness.configured || packageConfigured,
        approved: metaApproved || packageApproved,
      },
      "google-gemini": { configured: packageConfigured, approved: packageApproved },
      openai: { configured: packageConfigured, approved: packageApproved },
    },
    models: {
      ...SIMULATION_ONLY_CAPABILITIES.models,
      "angel-ai/angel-ai": { configured: angelConfigured, approved: angelApproved },
      "meta-model-api/muse-spark-1.3": {
        configured: readiness.configured, approved: metaApproved,
      },
      "meta-model-api/muse-ember-1.1": {
        configured: packageConfigured, approved: packageApproved,
      },
      "meta-model-api/muse-wonder-1.0": { configured: false, approved: false },
      "google-gemini/gemini-3.5-flash-lite": {
        configured: packageConfigured, approved: packageApproved,
      },
      "openai/gpt-6-luna": {
        configured: packageConfigured, approved: packageApproved,
      },
    },
  };
}

async function gatewayFromEnv(env: ChatEnv): Promise<IntegratedTriGateway | null> {
  if (!env.TRI_BRAIN_STATE || !env.TRI_BRAIN_CHECKPOINT ||
      !env.TRI_BRAIN_INTERNAL_TOKEN || !env.TRI_AUDIT_CHECKPOINT_SECRET) return null;
  if (!env.TRI_ACCESS_TEAM_DOMAIN || !env.TRI_ACCESS_AUDIENCE ||
      !env.TRI_ACCESS_ALLOWED_EMAILS) return null;
  const stub = env.TRI_BRAIN_STATE.get(
    env.TRI_BRAIN_STATE.idFromName("tri-brain-pilot-authority"),
  );
  const authority = new DurableStateClient(stub, env.TRI_BRAIN_INTERNAL_TOKEN);
  let layer2bStatus: DurableLayer2BStatus | null = null;
  let providerStatus: DurableProviderPackageStatus | null = null;
  try {
    [layer2bStatus, providerStatus] = await Promise.all([
      authority.layer2bStatus(),
      authority.providerPackageStatus(),
    ]);
  } catch { return null; }
  const approval = layer2bStatus.systemInstructionsApproval ?? undefined;
  const approved = layer2bApprovalValid(env, layer2bStatus);
  // Legacy env value is accepted as an alias, canonical ID is simulation.
  const rawProviderName = env.TRI_BRAIN_PROVIDER ?? "simulation";
  const providerName = rawProviderName === "fake" ? "simulation" : rawProviderName;
  const checkpointStub = env.TRI_BRAIN_CHECKPOINT.get(
    env.TRI_BRAIN_CHECKPOINT.idFromName("tri-brain-audit-checkpoint"),
  );
  const checkpointCall = async (path: string, body?: unknown) => {
    const response = await checkpointStub.fetch(new Request(
      `https://tri-brain-checkpoint${path}`,
      { method: body ? "POST" : "GET",
        headers: { "content-type": "application/json",
          "x-tri-internal-token": env.TRI_BRAIN_INTERNAL_TOKEN! },
        body: body ? JSON.stringify(body) : undefined },
    ));
    const parsed = await response.json().catch(() => null) as any;
    if (!response.ok || !parsed?.ok) throw new Error("checkpoint-store-unavailable");
    return parsed.value;
  };
  const checkpointStore = {
    async get() { return checkpointCall("/checkpoint-get"); },
    async put(checkpoint: unknown, options?: { rotateSignature?: boolean }) {
      await checkpointCall("/checkpoint-put", {
        ...(checkpoint as Record<string, unknown>),
        rotateSignature: options?.rotateSignature === true,
      });
    },
  };

  const common = {
    authority,
    controlFacts: capabilityFactsFromEnv(env, layer2bStatus, providerStatus),
    accessConfig: {
      teamDomain: env.TRI_ACCESS_TEAM_DOMAIN,
      audience: env.TRI_ACCESS_AUDIENCE,
      allowedEmails: env.TRI_ACCESS_ALLOWED_EMAILS.split(",")
        .map((e) => e.trim().toLowerCase()).filter(Boolean),
    },
    jwksCache: { current: null },
    checkpointSecret: env.TRI_AUDIT_CHECKPOINT_SECRET,
    checkpointStore,
    checkpointSecretRotationApproved:
      env.TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED === "true",
    environment: env.TRI_BRAIN_ENVIRONMENT,
    systemInstructionsApproval: approval,
    systemInstructionsApprovals: providerStatus.systemInstructionsApprovals,
    timeoutMs: Number(env.TRI_BRAIN_CHAT_TIMEOUT_MS) || undefined,
    angelQuota: angelQuotaCapsFromEnv(env),
  };

  // Effective Preview route: with the Tri-approved ANGEL key present
  // and valid quota, ANGEL is primary even if the legacy provider env
  // still says simulation. Meta stays explicit-only (Layer 2B parked).
  const angelKey = env.TRI_ANGEL_AI_API_KEY?.trim();
  const effectiveProvider =
    brainEnvironment(env) !== null && angelKey &&
    angelQuotaCapsFromEnv(env).valid && providerName !== "meta-model-api"
      ? "angel-ai" : providerName;
  if (!angelKey && providerPackageEnvReadiness(env).configured) {
    const byok = (provider: "google-gemini" | "openai" | "meta-model-api") =>
      createCloudflareByokProvider({
        provider,
        gatewayBaseUrl: env.TRI_AI_GATEWAY_BASE_URL,
        gatewayAuthToken: env.TRI_AI_GATEWAY_AUTH_TOKEN,
      });
    const muse = byok("meta-model-api");
    return new IntegratedTriGateway({
      ...common,
      provider: muse,
      providers: {
        "simulation/simulation": createSimulationProvider(),
        "google-gemini/gemini-3.5-flash-lite": byok("google-gemini"),
        "openai/gpt-6-luna": byok("openai"),
        "meta-model-api/muse-ember-1.1": muse,
      },
      route: {
        provider: "meta-model-api",
        model: "muse-ember-1.1",
        priceModel: "muse-ember-1.1",
      },
    });
  }
  if (effectiveProvider === "simulation") {
    return new IntegratedTriGateway({
      ...common,
      provider: createSimulationProvider(),
      providers: { "simulation/simulation": createSimulationProvider() },
      route: { provider: "simulation", model: "simulation", priceModel: "mock" },
    });
  }
  if (effectiveProvider === "angel-ai") {
    if (!brainEnvironment(env) || !angelKey) return null;
    if (!angelQuotaCapsFromEnv(env).valid) return null;
    const adapter = createAngelAiProvider({ apiKey: angelKey });
    const byok = (provider: "google-gemini" | "openai" | "meta-model-api") =>
      createCloudflareByokProvider({
        provider,
        gatewayBaseUrl: env.TRI_AI_GATEWAY_BASE_URL,
        gatewayAuthToken: env.TRI_AI_GATEWAY_AUTH_TOKEN,
      });
    return new IntegratedTriGateway({
      ...common,
      provider: adapter,
      providers: {
        "simulation/simulation": createSimulationProvider(),
        "angel-ai/angel-ai": adapter,
        "google-gemini/gemini-3.5-flash-lite": byok("google-gemini"),
        "openai/gpt-6-luna": byok("openai"),
        "meta-model-api/muse-ember-1.1": byok("meta-model-api"),
      },
      route: { provider: "angel-ai", model: "angel-ai", priceModel: "mock" },
    });
  }
  if (effectiveProvider === "meta-model-api") {
    const adapter = createMuseSparkAdapter({
      enabled: true,
      providerApproved: approved,
      budgetApproved: approved,
      systemInstructionsApproved: approved,
      systemInstructionsApproval: approval,
      environment: env.TRI_BRAIN_ENVIRONMENT,
      dailyCapUsd: layer2bStatus.budget.dailyCapUsd,
      monthlyCapUsd: layer2bStatus.budget.monthlyCapUsd,
      budgetVersion: layer2bStatus.budget.budgetVersion,
      budgetApprovalId: layer2bStatus.budget.budgetApprovalId,
      apiKey: env.TRI_MODEL_API_KEY,
      modelId: env.TRI_MODEL_ID,
      gatewayUrl: env.TRI_AI_GATEWAY_URL,
      gatewayAuthToken: env.TRI_AI_GATEWAY_AUTH_TOKEN,
      providerAllowlist: ["meta-model-api"],
      modelAllowlist: (env.TRI_MODEL_ALLOWLIST ?? "")
        .split(",").map((m) => m.trim()).filter(Boolean),
      endpointOriginAllowlist: (env.TRI_ENDPOINT_ORIGIN_ALLOWLIST ?? "")
        .split(",").map((o) => o.trim()).filter(Boolean),
      maxInputTokens: LAYER2B_PACKAGE.maxInputTokens,
      maxOutputTokens: LAYER2B_PACKAGE.maxOutputTokens,
    });
    return new IntegratedTriGateway({
      ...common,
      provider: adapter,
      providers: {
        "simulation/simulation": createSimulationProvider(),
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
      historyPartition: payload.historyPartition,
      action: typeof payload.action === "string" ? payload.action : "chat",
      model: typeof payload.model === "string" ? payload.model : undefined,
      previousRoute: typeof payload.previousRoute === "string"
        ? payload.previousRoute : undefined,
      maxOutputTokens: typeof payload.maxOutputTokens === "number"
        ? payload.maxOutputTokens : undefined,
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
    return Response.json(
      { ...(result.body ?? { ok: false }), routing: result.routing ?? null },
      { status: result.status },
    );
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
        historyPartition: result.historyPartition ?? null,
        routing: result.routing ?? null,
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
        const finishReason = usage?.finishReason ?? "unknown";
        const finishReasonClass = classifyFinishReason(finishReason);
        const truncated = finishReasonClass === "length";
        send("done", {
          requestId: result.requestId,
          state: truncated ? "truncated" : finishReasonClass === "completed" ? "completed" : "incomplete",
          finishReason,
          finishReasonClass,
          truncated,
          usage: usage ?? null,
          routing: result.routing ?? null,
        });
      } else if (state?.request === "CANCELLED") {
        send("cancelled", { requestId: result.requestId, state: "stopped" });
      } else {
        send("error", {
          requestId: result.requestId,
          state: "error",
          reason: result.getFailureReason?.() ??
            (state?.request === "FAILED" ? "request-failed" : "provider-error"),
        });
      }
      send("settlement", {
        requestId: result.requestId,
        settlement,
        usage: usage ?? null,
        routing: result.routing ?? null,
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

export async function handleChatSession(
  request: Request,
  env: ChatEnv = {},
): Promise<Response> {
  if (request.method !== "GET") {
    return Response.json({ ok: false, reason: "method-not-allowed" }, { status: 405 });
  }
  const gateway = await gatewayFromEnv(env);
  if (!gateway) {
    return Response.json(
      { ok: false, reason: "integrated-gateway-not-configured" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  const result = await gateway.authenticateSession(
    new URL(request.url).hostname,
    request.headers,
    { environment: env.TRI_BRAIN_ENVIRONMENT, deployment: env.TRI_BRAIN_DEPLOYMENT },
  );
  return Response.json(result.body, {
    status: result.status,
    headers: { "cache-control": "no-store" },
  });
}

export async function handleChat(
  request: Request,
  env: ChatEnv = {},
): Promise<Response> {
  const gateway = await gatewayFromEnv(env);
  if (!gateway) {
    // Fail closed until exact environment bindings/secrets exist.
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
