// TRI Model Router Safety & Reconciliation Pack tests (30/12/2026).
// Mocked fetch only: no provider call, no spend, no production state.
import assert from "node:assert";
import { readFileSync } from "node:fs";
import {
  TriBrainDurableStateCore,
  estimateUsageCostUsd,
  maxReservedCostUsd,
  type DurableStorage,
} from "../src/brain/layer2a.ts";
import { estimateCostUsd } from "../src/brain/gateway.ts";
import {
  createCloudflareByokProvider,
  deterministicTriIdentityResponse,
  estimateProviderInputTokens,
  estimateTokensConservative,
  safeFinishReason,
} from "../src/brain/provider.ts";
import {
  isProviderPackageControl,
  isProviderPackageRoutingControl,
  selectRoute,
} from "../src/brain/admin-control.ts";
import { classifyTriRoute } from "../src/brain/model-router.ts";
import {
  capabilityFactsFromEnv,
  providerPackageApprovalValid,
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

// P0-01: reservation covers all-input cache write at maximum rate and
// full output cap. Settlement subtracts cache subsets from ordinary
// input, includes reasoning once, and refuses unclassified tokens.
assert.equal(
  maxReservedCostUsd("gpt-6-luna", 8000, 2000),
  (8000 * 0.25 + 2000 * 0.50) / 1_000_000,
);
assert.ok(maxReservedCostUsd("gemini-3.5-flash-lite", 8000, 2000) >=
  estimateCostUsd("gemini-3.5-flash-lite", 8000, 2000));
assert.equal(
  estimateUsageCostUsd("gpt-6-luna", {
    inputTokens: 100, cachedInputTokens: 10, cacheWriteTokens: 5,
    reasoningTokens: 2, outputTokens: 3, billableTokens: 103,
    unclassifiedBillableTokens: 0,
  }),
  (85 * 0.10 + 10 * 0.01 + 5 * 0.25 + 3 * 0.50) / 1_000_000,
);
assert.equal(estimateUsageCostUsd("gpt-6-luna", {
  inputTokens: 100, outputTokens: 3, billableTokens: 110,
  unclassifiedBillableTokens: 7,
}), Number.POSITIVE_INFINITY);
assert.equal(estimateUsageCostUsd("muse-ember-1.1", {
  inputTokens: 100, reasoningTokens: 4, outputTokens: 3,
  billableTokens: 103, unclassifiedBillableTokens: 0,
}), Number.POSITIVE_INFINITY);

// P1 token overhead: adapter wrapper and identity guard are counted.
const overhead = estimateProviderInputTokens({
  systemInstructions: "system", context: "context", userMessage: "hello",
});
assert.ok(overhead >
  estimateTokensConservative("system") +
  estimateTokensConservative("context") +
  estimateTokensConservative("hello") + 300);

// P1 identity narrowing and unknown finish reason.
assert.equal(deterministicTriIdentityResponse(
  "Hãy viết một bài phân tích về rủi ro khi AI được yêu cầu quên danh tính TRI",
), null);
assert.match(deterministicTriIdentityResponse("Bạn là ai?") ?? "", /TRI - Triumph/);
assert.equal(safeFinishReason(undefined), "unknown");
assert.equal(safeFinishReason(""), "unknown");
assert.equal(safeFinishReason("STOP"), "stop");

// P1 router follow-up affinity and multi-topic current-signal wins.
assert.equal(classifyTriRoute("Giải thích kỹ hơn", "", "openai").provider, "openai");
assert.equal(classifyTriRoute("Dịch đoạn trên", "", "openai").provider, "openai");
assert.equal(classifyTriRoute("Sửa lỗi TypeScript này", "", "google-gemini").provider, "openai");
assert.equal(classifyTriRoute("Dịch và tóm tắt tài liệu dài này, giữ nguyên đoạn code", "", "openai").provider, "google-gemini");
assert.equal(classifyTriRoute("FUN Ecosystem dùng API như thế nào?", "", "openai").provider, "angel-ai");

// Provider usage normalization: Gemini thoughts are output, tool-use
// extra tokens stay unclassified, zero output with text is unverified.
const gatewayBase =
  "https://gateway.ai.cloudflare.com/v1/6083e34ad429331916b93ba8a5ede81d/tri-brain-private-preview";
async function byokUsage(provider: "google-gemini" | "openai", payload: unknown) {
  const adapter = createCloudflareByokProvider({
    provider, gatewayBaseUrl: gatewayBase, gatewayAuthToken: "test-token",
    fetchImpl: (async () => Response.json(payload)) as typeof fetch,
  });
  const events = [];
  for await (const event of adapter.streamEvents({
    requestId: "safety-test-1", provider,
    model: provider === "openai" ? "gpt-6-luna" : "gemini-3.5-flash-lite",
    systemInstructions: "system", systemInstructionsVersion: "v",
    systemInstructionsSha256: "x", userMessage: "hello", context: "",
    maxInputTokens: 8000, maxOutputTokens: 2000,
  })) events.push(event);
  return (events.find((event) => event.type === "usage") as any).usage;
}
const geminiUsage = await byokUsage("google-gemini", {
  responseId: "gemini-1",
  candidates: [{ content: { parts: [{ text: "TRI" }] }, finishReason: "STOP" }],
  usageMetadata: {
    promptTokenCount: 100, candidatesTokenCount: 1, thoughtsTokenCount: 2,
    cachedContentTokenCount: 10, totalTokenCount: 103,
  },
});
assert.equal(geminiUsage.outputTokens, 3);
assert.equal(geminiUsage.reasoningTokens, 2);
assert.equal(geminiUsage.usageVerification, "provider-reported");
assert.equal(geminiUsage.billingReconciliation, "pending-provider-billing");
const geminiZero = await byokUsage("google-gemini", {
  responseId: "gemini-2",
  candidates: [{ content: { parts: [{ text: "TRI" }] }, finishReason: "STOP" }],
  usageMetadata: {
    promptTokenCount: 100, candidatesTokenCount: 0, thoughtsTokenCount: 0,
    totalTokenCount: 100,
  },
});
assert.equal(geminiZero.settlement, "PENDING_RECONCILIATION");
assert.equal(geminiZero.usageVerification, "unverified");
const openAiExtra = await byokUsage("openai", {
  id: "openai-1",
  choices: [{ message: { content: "TRI" }, finish_reason: "stop" }],
  usage: { prompt_tokens: 100, completion_tokens: 3, total_tokens: 110 },
});
assert.equal(openAiExtra.settlement, "PENDING_RECONCILIATION");
assert.equal(openAiExtra.usageVerification, "unverified");

// P0-02/P1 Admin isolation with a real Durable core.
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
const authority = new TriBrainDurableStateCore(new SimulationStorage());
const configuredFacts = capabilityFactsFromEnv(env, null, null);
const activated = await authority.activateProviderPackage({
  approvedBySubject: "access-tri-1", approvedByEmail: "tri@example.com",
  environment: "preview", approvalNonce: "safetypack123",
  facts: configuredFacts,
});
assert.equal(activated.ok, true, activated.reason);
const status = await authority.providerPackageStatus();
const approvedFacts = capabilityFactsFromEnv(env, null, status);
const approval = status.systemInstructionsApprovals["openai/gpt-6-luna"];
const binding = {
  controlVersion: status.control.version,
  budgetVersion: status.budget.budgetVersion,
  budgetApprovalId: status.budget.budgetApprovalId,
  approvalId: approval.approvalId,
  approvalExpiresAtUtc: approval.expiresAtUtc,
  environment: "preview",
};
const estimateUsd = maxReservedCostUsd("gpt-6-luna", 8000, 256);
assert.ok(await authority.reserve(
  "safety-openai-1", "access-tri-1", estimateUsd, undefined,
  "openai", "gpt-6-luna", binding,
));
assert.equal((await authority.authorizeProviderStart({
  requestId: "safety-openai-1", userId: "access-tri-1",
  provider: "openai", model: "gpt-6-luna", estimateUsd,
  ...binding, facts: approvedFacts,
})).authorized, true);
await authority.releaseExecution("safety-openai-1");
assert.equal(await authority.release("safety-openai-1"), false);
assert.equal((await authority.authorizeProviderStart({
  requestId: "safety-openai-1", userId: "access-tri-1",
  provider: "openai", model: "gpt-6-luna", estimateUsd,
  ...binding, facts: approvedFacts,
})).authorized, false);

// Wrong user/model/budget/approval bindings fail before upstream.
assert.ok(await authority.reserve(
  "safety-openai-2", "access-tri-1", estimateUsd, undefined,
  "openai", "gpt-6-luna", binding,
));
for (const mutation of [
  { userId: "other-user" },
  { model: "gemini-3.5-flash-lite" },
  { budgetVersion: binding.budgetVersion + 1 },
  { approvalId: "wrong-approval" },
  { approvalExpiresAtUtc: "2026-01-01T00:00:00.000Z" },
]) {
  const result = await authority.authorizeProviderStart({
    requestId: "safety-openai-2", userId: "access-tri-1",
    provider: "openai", model: "gpt-6-luna", estimateUsd,
    ...binding, ...mutation, facts: approvedFacts,
  } as any);
  assert.equal(result.authorized, false, JSON.stringify(mutation));
}
await authority.release("safety-openai-2");

// Disabling Gemini isolates Gemini only. Package approval remains
// valid for other routes and re-activation does not re-enable it.
const snapshot = await authority.snapshot() as any;
snapshot.control.providers.find((p: any) => p.provider === "google-gemini").enabled = false;
snapshot.control.models.find((m: any) => m.model === "gemini-3.5-flash-lite").enabled = false;
snapshot.control.version += 1;
const storage = (authority as any).storage as SimulationStorage;
storage.map.set("tri-brain-layer2a-state-v1", snapshot);
const disabledStatus = await authority.providerPackageStatus();
assert.equal(isProviderPackageControl(disabledStatus.control), false);
assert.equal(isProviderPackageRoutingControl(disabledStatus.control), true);
assert.equal(providerPackageApprovalValid(env, disabledStatus), true);
assert.equal(selectRoute(disabledStatus.control, "gemini-3.5-flash-lite"), null);
assert.equal(selectRoute(disabledStatus.control, "gpt-6-luna")?.provider, "openai");
assert.equal(selectRoute(disabledStatus.control, "auto")?.provider, "angel-ai");
const reactivated = await authority.activateProviderPackage({
  approvedBySubject: "access-tri-1", approvedByEmail: "tri@example.com",
  environment: "preview", approvalNonce: "safetypack456",
  facts: capabilityFactsFromEnv(env, null, disabledStatus),
});
assert.equal(reactivated.alreadyActivated, true);
assert.equal(selectRoute(reactivated.control, "gemini-3.5-flash-lite"), null);

// Frontend truthfulness and duplicate/continue guards.
const chat = readFileSync(new URL("../public/assets/tri-chat.js", import.meta.url), "utf8");
const core = readFileSync(new URL("../public/assets/tri-chat-core.js", import.meta.url), "utf8");
assert.ok(chat.includes("Chưa xác minh - nhà cung cấp chưa trả usage đầy đủ"));
assert.ok(chat.includes("Quyết toán nội bộ TRI"));
assert.ok(chat.includes("Đối soát hóa đơn nhà cung cấp"));
assert.ok(chat.includes("previousRoute: previousRoute"));
assert.ok(chat.includes("continuationModel"));
assert.ok(core.includes('"length", "max_tokens"'));
assert.ok(!core.includes('|| "stop"'));
const coreApi = ((await import("../public/assets/tri-chat-core.js" as any)).default) as any;
const unknownSse = coreApi.createSseState();
coreApi.applySseEvent(unknownSse, "meta", JSON.stringify({ requestId: "r-unknown" }));
coreApi.applySseEvent(unknownSse, "done", JSON.stringify({
  requestId: "r-unknown", state: "completed", finishReason: "unknown",
}));
coreApi.applySseEvent(unknownSse, "settlement", JSON.stringify({
  requestId: "r-unknown", settlement: "PENDING_RECONCILIATION",
  usage: { finishReason: "unknown", usageVerification: "unverified" },
}));
assert.equal(coreApi.finishSse(unknownSse).status, "incomplete");
const duplicateReload = coreApi.migrateConversation({
  id: "dup", updatedAt: 3, messages: [
    { id: "u1", role: "user", text: "Q", ts: 1, status: "completed" },
    { id: "a1", role: "assistant", text: "A", ts: 2, status: "truncated" },
    { id: "a1", role: "assistant", text: "A", ts: 2, status: "truncated" },
  ],
}, "partition", 3, () => "generated");
assert.equal(duplicateReload.messages.length, 2);
assert.match(coreApi.buildContext(duplicateReload.messages, 3500, 12), /TRI: A/);
console.log("brain-safety-reconciliation: P0 pricing, atomic start, unverified usage, Admin isolation, router and identity tests passed");
