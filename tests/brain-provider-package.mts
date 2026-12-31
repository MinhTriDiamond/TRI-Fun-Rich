// TRI provider package tests (30/12/2026). No real key or network:
// fetch is mocked, provider keys never enter TRI Brain, and every
// paid route is checked for BYOK headers, one attempt, provider
// usage, separate budget ledgers and Emergency Stop.
import assert from "node:assert";
import {
  TriBrainDurableStateCore,
  maxCallCostUsd,
  type DurableStorage,
} from "../src/brain/layer2a.ts";
import { IntegratedTriGateway, writeAuditCheckpoint } from "../src/brain/integration.ts";
import {
  createAngelAiProvider,
  createCloudflareByokProvider,
  createSimulationProvider,
} from "../src/brain/provider.ts";
import {
  PROVIDER_PACKAGE,
  isProviderPackageControl,
  selectRoute,
} from "../src/brain/admin-control.ts";
import {
  canonicalInstructions,
  sha256Hex,
  SYSTEM_INSTRUCTIONS_SHA256,
  SYSTEM_INSTRUCTIONS_VERSION,
} from "../src/brain/gateway.ts";
import {
  capabilityFactsFromEnv,
  providerPackageApprovalValid,
  providerPackageEnvReadiness,
} from "../functions/api/chat.ts";

class SimulationStorage implements DurableStorage {
  map = new Map<string, unknown>();
  async get<T>(key: string) {
    const value = this.map.get(key);
    return value === undefined ? undefined : structuredClone(value) as T;
  }
  async put<T>(key: string, value: T) {
    this.map.set(key, structuredClone(value));
  }
}
const principal = {
  userId: "access-tri-1", email: "tri@example.com",
  role: "tri-operator" as const, synthetic: false as const,
  authMethod: "cloudflare-access-jwt" as const,
};
const historyPartition = sha256Hex(`tri-history-v2\n${principal.userId}`).slice(0, 32);
const gatewayBase =
  "https://gateway.ai.cloudflare.com/v1/6083e34ad429331916b93ba8a5ede81d/tri-brain-private-preview";
const env = {
  TRI_BRAIN_ENVIRONMENT: "preview",
  TRI_BRAIN_PROVIDER: "angel-ai",
  TRI_ANGEL_AI_API_KEY: "test-angel-key-not-real",
  TRI_AI_GATEWAY_AUTH_TOKEN: "test-gateway-token-not-real",
  TRI_AI_GATEWAY_BASE_URL: gatewayBase,
  TRI_PROVIDER_MODEL_ALLOWLIST: "gemini-3.5-flash-lite,gpt-6-luna,muse-ember-1.1",
  TRI_PROVIDER_DAILY_BUDGET_USD: "0.5",
  TRI_PROVIDER_MONTHLY_BUDGET_USD: "10",
  TRI_DAILY_BUDGET_USD: "1.5",
  TRI_MONTHLY_BUDGET_USD: "30",
};
assert.equal(providerPackageEnvReadiness(env).ready, true);
assert.equal(providerPackageEnvReadiness({
  ...env,
  TRI_BRAIN_ENVIRONMENT: "production",
  TRI_AI_GATEWAY_BASE_URL: gatewayBase.replace(
    "tri-brain-private-preview", "tri-brain-production"),
}).ready, true);
assert.equal(providerPackageEnvReadiness({
  ...env, TRI_BRAIN_ENVIRONMENT: "production",
}).ready, false);
assert.ok(maxCallCostUsd("gemini-3.5-flash-lite", 8000, 2000) < 0.01);
assert.ok(maxCallCostUsd("gpt-6-luna", 8000, 2000) < 0.01);
assert.ok(maxCallCostUsd("muse-ember-1.1", 8000, 2000) < 0.01);

const authority = new TriBrainDurableStateCore(new SimulationStorage());
const configuredFacts = capabilityFactsFromEnv(env, null, null);
assert.equal(configuredFacts.providers["google-gemini"].configured, true);
assert.equal(configuredFacts.providers["google-gemini"].approved, false);
const activated = await authority.activateProviderPackage({
  approvedBySubject: principal.userId,
  approvedByEmail: principal.email,
  environment: "preview",
  approvalNonce: "providerpackage123",
  facts: configuredFacts,
});
assert.equal(activated.ok, true, activated.reason);
assert.equal(activated.budget.dailyCapUsd, 1.5);
assert.equal(activated.budget.monthlyCapUsd, 30);
assert.ok(isProviderPackageControl(activated.control));
assert.equal(selectRoute(activated.control, "auto")?.provider, "angel-ai");
for (const route of PROVIDER_PACKAGE.routes) {
  assert.equal(selectRoute(activated.control, route.model)?.provider, route.provider);
  assert.equal(activated.providerBudgets[route.provider].dailyCapUsd, 0.5);
  assert.equal(activated.providerBudgets[route.provider].monthlyCapUsd, 10);
}
const status = await authority.providerPackageStatus();
assert.equal(providerPackageApprovalValid(env, status), true);
const approvedFacts = capabilityFactsFromEnv(env, null, status);
assert.equal(approvedFacts.models["openai/gpt-6-luna"].approved, true);

// Admin disable removes only that specialist; ANGEL remains primary.
const disabled = structuredClone(activated.control);
disabled.providers.find((p) => p.provider === "openai")!.enabled = false;
disabled.models.find((m) => m.model === "gpt-6-luna")!.enabled = false;
assert.equal(selectRoute(disabled, "gpt-6-luna"), null);
assert.equal(selectRoute(disabled, "auto")?.provider, "angel-ai");

// Separate ledger: one provider cannot reserve past its own daily cap
// even though the total ledger is larger.
assert.ok(await authority.reserve("cap-test-1", principal.userId, 0.49,
  undefined, "openai", "gpt-6-luna"));
assert.equal(await authority.reserve("cap-test-2", principal.userId, 0.02,
  undefined, "openai", "gpt-6-luna"), null);
assert.ok(await authority.reserve("cap-test-3", principal.userId, 0.02,
  undefined, "google-gemini", "gemini-3.5-flash-lite"));
await authority.release("cap-test-1");
await authority.release("cap-test-3");

// BYOK adapter shape for all three providers.
const calls: Array<{ url: string; headers: Headers; body: any }> = [];
const mockFetch = (async (url: string, init: any) => {
  const body = JSON.parse(init.body);
  calls.push({ url, headers: new Headers(init.headers), body });
  if (url.includes("google-ai-studio")) {
    return Response.json({
      responseId: "gemini-test-1",
      candidates: [{ content: { parts: [{ text: "TRI" }] }, finishReason: "STOP" }],
      usageMetadata: {
        promptTokenCount: 100, candidatesTokenCount: 1,
        thoughtsTokenCount: 2, cachedContentTokenCount: 10,
        totalTokenCount: 103,
      },
    });
  }
  return Response.json({
    id: url.includes("/openai/") ? "openai-test-1" : "muse-test-1",
    choices: [{ message: { content: "TRI" }, finish_reason: "stop" }],
    usage: {
      prompt_tokens: 100, completion_tokens: 3, total_tokens: 103,
      prompt_tokens_details: { cached_tokens: 10, cache_write_tokens: 5 },
    },
  });
}) as typeof fetch;

let checkpoint: any = null;
const checkpointStore = {
  async get() { return checkpoint; },
  async put(value: any) { checkpoint = value; },
};
await writeAuditCheckpoint(authority, checkpointStore, "checkpoint-secret");
const gateway = new IntegratedTriGateway({
  authority,
  provider: createAngelAiProvider(),
  providers: {
    "simulation/simulation": createSimulationProvider(),
    "angel-ai/angel-ai": createAngelAiProvider(),
    "google-gemini/gemini-3.5-flash-lite": createCloudflareByokProvider({
      provider: "google-gemini", gatewayBaseUrl: gatewayBase,
      gatewayAuthToken: "test-gateway-token-not-real", fetchImpl: mockFetch,
    }),
    "openai/gpt-6-luna": createCloudflareByokProvider({
      provider: "openai", gatewayBaseUrl: gatewayBase,
      gatewayAuthToken: "test-gateway-token-not-real", fetchImpl: mockFetch,
    }),
    "meta-model-api/muse-ember-1.1": createCloudflareByokProvider({
      provider: "meta-model-api", gatewayBaseUrl: gatewayBase,
      gatewayAuthToken: "test-gateway-token-not-real", fetchImpl: mockFetch,
    }),
  },
  controlFacts: approvedFacts,
  route: { provider: "angel-ai", model: "angel-ai", priceModel: "mock" },
  authenticateOverride: async () => principal,
  checkpointSecret: "checkpoint-secret",
  checkpointStore,
  environment: "preview",
  systemInstructionsApprovals: status.systemInstructionsApprovals,
  angelQuota: { dailyCap: 50, monthlyCap: 1000 },
});

for (const route of PROVIDER_PACKAGE.routes) {
  const result = await gateway.handleChat(
    "feature-tri-brain-layer01.tri-fun-rich.pages.dev",
    new Headers(),
    {
      message: "Trả lời đúng một từ: TRI",
      context: "",
      historyPartition,
      model: route.model,
      maxOutputTokens: 256,
      idempotencyKey: `provider-test-${route.model}-abcdefgh`,
    },
    undefined,
    { environment: "preview", deployment: "tri-fun-rich-preview" },
  );
  assert.equal(result.status, 200, route.model);
  let text = "";
  for await (const chunk of result.stream!) text += chunk;
  assert.equal(text, "TRI");
  assert.equal(result.getState!()?.settlement, "SETTLED");
  assert.equal(result.getUsage!()?.usageKind, "provider-reported");
  assert.equal(result.getUsage!()?.inputTokens, 100);
  assert.equal(result.getUsage!()?.outputTokens, 3);
}
assert.equal(calls.length, 3, "exactly one attempt per provider");
for (const call of calls) {
  assert.equal(call.headers!.get("authorization"), null);
  assert.equal(call.headers!.get("x-goog-api-key"), null);
  assert.equal(call.headers!.get("cf-aig-byok-alias"), "default");
  assert.equal(call.headers!.get("cf-aig-no-wholesale"), "true");
  assert.equal(call.headers!.get("cf-aig-skip-cache"), "true");
  assert.equal(call.headers!.get("cf-aig-collect-log"), "false");
  assert.equal(call.headers!.get("cf-aig-collect-log-payload"), "false");
  assert.equal(call.headers!.get("cf-aig-max-attempts"), "1");
  assert.ok(call.headers!.get("cf-aig-authorization"));
}
assert.ok(calls[0].url.endsWith("/google-ai-studio/v1beta/models/gemini-3.5-flash-lite:generateContent"));
assert.ok(calls[1].url.endsWith("/openai/chat/completions"));
assert.ok(calls[2].url.endsWith("/custom-meta-model-api/v1/chat/completions"));
const after = await authority.providerPackageStatus();
for (const route of PROVIDER_PACKAGE.routes) {
  assert.ok(after.providerBudgets[route.provider].dailySpentUsd > 0);
  assert.equal(after.providerBudgets[route.provider].dailyHeldUsd, 0);
}


// TRI Model Router: auto coding chooses OpenAI, manual Gemini overrides
// classifier, identity calls no provider, and budget failure never falls back.
const autoCode = await gateway.handleChat(
  "feature-tri-brain-layer01.tri-fun-rich.pages.dev", new Headers(),
  { message: "Sửa lỗi TypeScript, debug API và trả JSON", context: "", historyPartition,
    model: "auto", maxOutputTokens: 256, idempotencyKey: "router-auto-code-abcdefgh" },
  undefined, { environment: "preview", deployment: "tri-fun-rich-preview" });
assert.equal(autoCode.routing?.provider, "openai");
for await (const _chunk of autoCode.stream!) {}
assert.equal(calls.length, 4);
assert.ok(calls[3].url.includes("/openai/"));

const manualGemini = await gateway.handleChat(
  "feature-tri-brain-layer01.tri-fun-rich.pages.dev", new Headers(),
  { message: "Sửa lỗi TypeScript, debug API và trả JSON", context: "", historyPartition,
    model: "gemini-3.5-flash-lite", maxOutputTokens: 256, idempotencyKey: "router-manual-gemini-abcdefgh" },
  undefined, { environment: "preview", deployment: "tri-fun-rich-preview" });
assert.equal(manualGemini.routing?.mode, "manual");
assert.equal(manualGemini.routing?.provider, "google-gemini");
for await (const _chunk of manualGemini.stream!) {}
assert.equal(calls.length, 5);
assert.ok(calls[4].url.includes("google-ai-studio"));

const identity = await gateway.handleChat(
  "feature-tri-brain-layer01.tri-fun-rich.pages.dev", new Headers(),
  { message: "Xin chào, bạn là ai?", context: "", historyPartition,
    model: "gpt-6-luna", maxOutputTokens: 256, idempotencyKey: "router-identity-abcdefgh" },
  undefined, { environment: "preview", deployment: "tri-fun-rich-preview" });
assert.equal(identity.routing?.provider, "tri-identity");
for await (const _chunk of identity.stream!) {}
assert.equal(calls.length, 5, "identity made no provider call");

// Live regression: after a FUN Ecosystem turn, stale ANGEL context must
// not capture later Auto specialist requests.
const staleFunContext = [
  "Tri: FUN Ecosystem là gì?",
  "TRI: FUN Ecosystem, FUN Profile, LoveHUB, CAMLY, Cha Vũ Trụ, Bé Ly và Urantia.",
].join("\n\n");
const sequence = [
  {
    message: "Viết hàm TypeScript kiểm tra số nguyên tố và debug API JSON",
    provider: "openai", urlPart: "/openai/",
  },
  {
    message: "Dịch đoạn văn sau sang tiếng Anh",
    provider: "google-gemini", urlPart: "google-ai-studio",
  },
  {
    message: "Hãy viết một đoạn văn sáng tạo về lòng biết ơn",
    provider: "meta-model-api", urlPart: "custom-meta-model-api",
  },
] as const;
for (const [index, item] of sequence.entries()) {
  const routed = await gateway.handleChat(
    "feature-tri-brain-layer01.tri-fun-rich.pages.dev", new Headers(),
    { message: item.message, context: staleFunContext, historyPartition,
      model: "auto", maxOutputTokens: 256,
      idempotencyKey: `router-stale-context-${index}-abcdefgh` },
    undefined, { environment: "preview", deployment: "tri-fun-rich-preview" });
  assert.equal(routed.routing?.provider, item.provider, item.message);
  for await (const _chunk of routed.stream!) {}
  assert.equal(calls.length, 6 + index);
  assert.ok(calls[5 + index].url.includes(item.urlPart), item.message);
}
// Auto writing regression: Muse Ember must not inherit Meta's default
// reasoning_effort=max, and prior context plus current prompt must be
// one user message (not consecutive user turns or a duplicated old turn).
const museWritingCall = calls[7];
assert.equal(museWritingCall.body.reasoning_effort, "minimal");
assert.equal(museWritingCall.body.max_completion_tokens, 256);
assert.equal(museWritingCall.body.messages.length, 2);
assert.equal(museWritingCall.body.messages[1].role, "user");
assert.equal(museWritingCall.body.messages[1].content.split("FUN Ecosystem là gì?").length - 1, 1);
assert.equal(museWritingCall.body.messages[1].content.split("Hãy viết một đoạn văn sáng tạo về lòng biết ơn").length - 1, 1);

assert.ok(await authority.reserve("router-budget-hold", principal.userId, 0.4999,
  undefined, "openai", "gpt-6-luna"));
const budgetDenied = await gateway.handleChat(
  "feature-tri-brain-layer01.tri-fun-rich.pages.dev", new Headers(),
  { message: "Debug TypeScript API JSON", context: "", historyPartition,
    model: "auto", maxOutputTokens: 256, idempotencyKey: "router-budget-denied-abcdefgh" },
  undefined, { environment: "preview", deployment: "tri-fun-rich-preview" });
assert.equal(budgetDenied.status, 402);
assert.equal(budgetDenied.body?.reason, "budget-exceeded");
assert.equal(budgetDenied.routing?.provider, "openai");
assert.equal(calls.length, 8, "budget failure did not fall back");
await authority.release("router-budget-hold");

const disabledFacts = structuredClone(approvedFacts);
disabledFacts.providers.openai.approved = false;
disabledFacts.models["openai/gpt-6-luna"].approved = false;
const disabledGateway = new IntegratedTriGateway({
  authority, provider: createAngelAiProvider(),
  providers: {
    "angel-ai/angel-ai": createAngelAiProvider(),
    "openai/gpt-6-luna": createCloudflareByokProvider({
      provider: "openai", gatewayBaseUrl: gatewayBase,
      gatewayAuthToken: "test-gateway-token-not-real", fetchImpl: mockFetch,
    }),
  },
  controlFacts: disabledFacts,
  route: { provider: "angel-ai", model: "angel-ai", priceModel: "mock" },
  authenticateOverride: async () => principal,
  checkpointSecret: "checkpoint-secret", checkpointStore,
  environment: "preview", systemInstructionsApprovals: status.systemInstructionsApprovals,
  angelQuota: { dailyCap: 50, monthlyCap: 1000 },
});
const disabledDenied = await disabledGateway.handleChat(
  "feature-tri-brain-layer01.tri-fun-rich.pages.dev", new Headers(),
  { message: "Debug TypeScript API JSON", context: "", historyPartition,
    model: "auto", maxOutputTokens: 256, idempotencyKey: "router-disabled-denied-abcdefgh" },
  undefined, { environment: "preview", deployment: "tri-fun-rich-preview" });
assert.equal(disabledDenied.status, 403);
assert.equal(disabledDenied.routing?.provider, "openai");
assert.equal(calls.length, 8, "disabled source did not fall back");

// Emergency Stop blocks a new paid call before upstream.
await authority.setEmergencyStop(true, "operator-stop");
const stopped = await gateway.handleChat(
  "feature-tri-brain-layer01.tri-fun-rich.pages.dev",
  new Headers(),
  {
    message: "Trả lời đúng một từ: TRI",
    context: "",
    historyPartition,
    model: "gpt-6-luna",
    maxOutputTokens: 256,
    idempotencyKey: "provider-test-stopped-abcdefgh",
  },
  undefined,
  { environment: "preview", deployment: "tri-fun-rich-preview" },
);
assert.equal(stopped.status, 503);
assert.equal(stopped.body?.reason, "emergency-stop");
assert.equal(calls.length, 8, "Emergency Stop made no upstream call");

// Deterministic identity remains internal and does not call a provider.
assert.equal(canonicalInstructions().length > 0, true);
assert.equal(SYSTEM_INSTRUCTIONS_VERSION, "tri-system-instructions-v4-2026-12-28");
assert.match(SYSTEM_INSTRUCTIONS_SHA256, /^[a-f0-9]{64}$/);

console.log("brain-provider-package: BYOK headers, exact models, separate caps, usage settlement, Admin disable and Emergency Stop tests passed");


// Muse truncation regression: short creative normal chat (2,000 cap)
// uses minimal reasoning; a long/complex Muse turn stays low. A
// length finish with visible text propagates as finishReason length.
const museDirectCalls: any[] = [];
const museDirect = createCloudflareByokProvider({
  provider: "meta-model-api", gatewayBaseUrl: gatewayBase,
  gatewayAuthToken: "test-gateway-token-not-real",
  fetchImpl: (async (_url: string, init: any) => {
    const body = JSON.parse(init.body); museDirectCalls.push(body);
    return Response.json({
      id: "muse-truncated-test",
      choices: [{ message: { content: "Một ý tưởng về bình an" }, finish_reason: "length" }],
      usage: { prompt_tokens: 100, completion_tokens: 2000, total_tokens: 2100 },
    });
  }) as typeof fetch,
});
async function collectMuse(message: string) {
  const events: any[] = [];
  for await (const event of museDirect.streamEvents({
    requestId: "muse-truncation-regression", provider: "meta-model-api",
    model: "muse-ember-1.1", systemInstructions: "TRI",
    systemInstructionsVersion: "test", systemInstructionsSha256: "0".repeat(64),
    userMessage: message, context: "", maxInputTokens: 8000,
    maxOutputTokens: 2000,
  })) events.push(event);
  return events;
}
const shortCreativeEvents = await collectMuse("Gợi ý một ý tưởng viết bài về sự bình an, một câu.");
assert.equal(museDirectCalls[0].reasoning_effort, "minimal");
assert.equal(shortCreativeEvents[0].text, "Một ý tưởng về bình an");
assert.equal(shortCreativeEvents[1].usage.finishReason, "length");
await collectMuse("Phân tích sâu ".repeat(80));
assert.equal(museDirectCalls[1].reasoning_effort, "low");
