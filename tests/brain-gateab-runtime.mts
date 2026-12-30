// TRI GATE A Source Safety + GATE B Runtime Acceptance.
// Simulation and mocked Durable storage only. No provider call, no
// spend, no production state.
import assert from "node:assert";
import {
  TriBrainDurableStateCore,
  maxReservedCostUsd,
  type DurableStorage,
} from "../src/brain/layer2a.ts";
import { IntegratedTriGateway } from "../src/brain/integration.ts";
import {
  classifyFinishReason,
  createSimulationProvider,
} from "../src/brain/provider.ts";
import { classifyTriRoute } from "../src/brain/model-router.ts";
import { capabilityFactsFromEnv } from "../functions/api/chat.ts";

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
const gatewayBase =
  "https://gateway.ai.cloudflare.com/v1/6083e34ad429331916b93ba8a5ede81d/tri-brain-private-preview";
const env = {
  TRI_BRAIN_ENVIRONMENT: "preview",
  TRI_BRAIN_PROVIDER: "angel-ai",
  TRI_ANGEL_AI_API_KEY: "simulation-only",
  TRI_AI_GATEWAY_AUTH_TOKEN: "simulation-only",
  TRI_AI_GATEWAY_BASE_URL: gatewayBase,
  TRI_PROVIDER_MODEL_ALLOWLIST: "gemini-3.5-flash-lite,gpt-6-luna,muse-ember-1.1",
  TRI_PROVIDER_DAILY_BUDGET_USD: "0.5",
  TRI_PROVIDER_MONTHLY_BUDGET_USD: "10",
  TRI_DAILY_BUDGET_USD: "1.5",
  TRI_MONTHLY_BUDGET_USD: "30",
};

async function activatedAuthority(storage = new SimulationStorage()) {
  const authority = new TriBrainDurableStateCore(storage);
  const facts = capabilityFactsFromEnv(env, null, null);
  const activated = await authority.activateProviderPackage({
    approvedBySubject: "access-tri-1", approvedByEmail: "tri@example.com",
    environment: "preview", approvalNonce: "gateab123456", facts,
  });
  assert.equal(activated.ok, true, activated.reason);
  const status = await authority.providerPackageStatus();
  return {
    storage, authority, status,
    facts: capabilityFactsFromEnv(env, null, status),
  };
}
function bindingFor(status: any, provider: string, model: string) {
  const approval = status.systemInstructionsApprovals[`${provider}/${model}`];
  return {
    controlVersion: status.control.version,
    budgetVersion: status.budget.budgetVersion,
    budgetApprovalId: status.budget.budgetApprovalId,
    approvalId: approval.approvalId,
    approvalExpiresAtUtc: approval.expiresAtUtc,
    environment: "preview",
  };
}

// START-ONCE, replay, release protection, restart persistence.
{
  const { storage, authority, status, facts } = await activatedAuthority();
  const binding = bindingFor(status, "openai", "gpt-6-luna");
  const estimateUsd = maxReservedCostUsd("gpt-6-luna", 8000, 256);
  assert.ok(await authority.reserve("gate-start-1", "access-tri-1", estimateUsd,
    undefined, "openai", "gpt-6-luna", binding));
  const input = {
    requestId: "gate-start-1", userId: "access-tri-1", provider: "openai",
    model: "gpt-6-luna", estimateUsd, ...binding, facts,
  };
  assert.equal((await authority.authorizeProviderStart(input)).authorized, true);
  assert.equal((await authority.snapshot()).reservations["gate-start-1"].state,
    "upstream-authorized");
  assert.equal((await authority.authorizeProviderStart(input)).reason,
    "provider-start-already-authorized");
  assert.equal(await authority.release("gate-start-1"), false);
  await authority.releaseExecution("gate-start-1");
  const restarted = new TriBrainDurableStateCore(storage);
  assert.equal((await restarted.authorizeProviderStart(input)).authorized, false);
  assert.equal(await restarted.release("gate-start-1"), false);
  assert.equal(await restarted.markUncertain("gate-start-1", "uncertain-dispatch"), true);
  assert.equal(await restarted.release("gate-start-1"), false);
  assert.ok((await restarted.snapshot()).audit.some(
    (entry) => entry.reason === "provider-start-replay-denied"));
}

// ANGEL quota transition is atomic with final authorization; direct
// markAngelQuota cannot start upstream.
{
  const { authority, status, facts } = await activatedAuthority();
  const binding = {
    controlVersion: status.control.version,
    budgetVersion: status.budget.budgetVersion,
    budgetApprovalId: status.budget.budgetApprovalId,
    environment: "preview",
  };
  assert.ok(await authority.reserve("gate-angel-1", "access-tri-1", 0,
    undefined, "angel-ai", "angel-ai", binding));
  assert.ok(await authority.reserveAngelQuota({
    id: "gate-angel-1", userId: "access-tri-1", dailyCap: 50,
    monthlyCap: 1000, provider: "angel-ai", environment: "preview",
    scope: "chat",
  }));
  assert.equal(await authority.markAngelQuota("gate-angel-1", "upstream-started"), false);
  assert.equal((await authority.authorizeProviderStart({
    requestId: "gate-angel-1", userId: "access-tri-1", provider: "angel-ai",
    model: "angel-ai", estimateUsd: 0, ...binding, facts,
  })).authorized, true);
  const snapshot = await authority.snapshot();
  assert.equal(snapshot.reservations["gate-angel-1"].state, "upstream-authorized");
  assert.equal(snapshot.angelQuota?.reservations["gate-angel-1"].state,
    "upstream-started");
  assert.equal(await authority.release("gate-angel-1"), false);
  assert.equal(await authority.markAngelQuota("gate-angel-1", "released-before-upstream"), false);
}

// Overrun/unpriced locks only affected provider, audit exists, other
// provider still reserves/authorizes, reconciliation unlocks.
{
  const { authority, status, facts } = await activatedAuthority();
  const openBinding = bindingFor(status, "openai", "gpt-6-luna");
  const geminiBinding = bindingFor(status, "google-gemini", "gemini-3.5-flash-lite");
  const estimateUsd = maxReservedCostUsd("gpt-6-luna", 8000, 256);
  assert.ok(await authority.reserve("gate-overrun", "access-tri-1", estimateUsd,
    undefined, "openai", "gpt-6-luna", openBinding));
  assert.equal((await authority.authorizeProviderStart({
    requestId: "gate-overrun", userId: "access-tri-1", provider: "openai",
    model: "gpt-6-luna", estimateUsd, ...openBinding, facts,
  })).authorized, true);
  await authority.releaseExecution("gate-overrun");
  const overrun = await authority.settle("gate-overrun", estimateUsd + 0.001) as any;
  assert.equal(overrun.state, "uncertain");
  assert.equal(overrun.reconciliationLockReason, "reservation-overrun");
  assert.equal(await authority.reserve("gate-openai-blocked", "access-tri-1",
    estimateUsd, undefined, "openai", "gpt-6-luna", openBinding), null);
  const geminiEstimate = maxReservedCostUsd("gemini-3.5-flash-lite", 8000, 256);
  assert.ok(await authority.reserve("gate-gemini-ok", "access-tri-1",
    geminiEstimate, undefined, "google-gemini", "gemini-3.5-flash-lite",
    geminiBinding));
  assert.equal((await authority.authorizeProviderStart({
    requestId: "gate-gemini-ok", userId: "access-tri-1",
    provider: "google-gemini", model: "gemini-3.5-flash-lite",
    estimateUsd: geminiEstimate, ...geminiBinding, facts,
  })).authorized, true);
  await authority.releaseExecution("gate-gemini-ok");
  assert.ok((await authority.snapshot()).audit.some(
    (entry) => entry.reason === "provider-reconciliation-lock"));
  assert.equal((await authority.reconcile("gate-overrun", estimateUsd + 0.001) as any).state,
    "settled");
  assert.ok(await authority.reserve("gate-openai-after", "access-tri-1",
    estimateUsd, undefined, "openai", "gpt-6-luna", openBinding));
}

// Approval expiry and Admin disable isolation at final authorization.
{
  const { storage, authority, status, facts } = await activatedAuthority();
  const binding = bindingFor(status, "openai", "gpt-6-luna");
  const estimateUsd = maxReservedCostUsd("gpt-6-luna", 8000, 256);
  assert.ok(await authority.reserve("gate-expiry", "access-tri-1", estimateUsd,
    undefined, "openai", "gpt-6-luna", binding));
  const state: any = await authority.snapshot();
  state.systemInstructionsApprovals["openai/gpt-6-luna"].expiresAtUtc =
    "2026-01-01T00:00:00.000Z";
  storage.map.set("tri-brain-layer2a-state-v1", state);
  assert.equal((await authority.authorizeProviderStart({
    requestId: "gate-expiry", userId: "access-tri-1", provider: "openai",
    model: "gpt-6-luna", estimateUsd, ...binding, facts,
  })).authorized, false);
  assert.equal(await authority.release("gate-expiry"), true);
}

// Admin disable isolation at final authorization.
{
  const { storage, authority, status, facts } = await activatedAuthority();
  const state: any = await authority.snapshot();
  state.control.providers.find((item: any) => item.provider === "google-gemini").enabled = false;
  state.control.models.find((item: any) => item.model === "gemini-3.5-flash-lite").enabled = false;
  state.control.version += 1;
  storage.map.set("tri-brain-layer2a-state-v1", state);
  const geminiBinding = { ...bindingFor(status, "google-gemini", "gemini-3.5-flash-lite"), controlVersion: state.control.version };
  const openBinding = { ...bindingFor(status, "openai", "gpt-6-luna"), controlVersion: state.control.version };
  const geminiEstimate = maxReservedCostUsd("gemini-3.5-flash-lite", 8000, 256);
  const openEstimate = maxReservedCostUsd("gpt-6-luna", 8000, 256);
  assert.ok(await authority.reserve("gate-disable-gemini", "access-tri-1", geminiEstimate, undefined, "google-gemini", "gemini-3.5-flash-lite", geminiBinding));
  assert.equal((await authority.authorizeProviderStart({ requestId: "gate-disable-gemini", userId: "access-tri-1", provider: "google-gemini", model: "gemini-3.5-flash-lite", estimateUsd: geminiEstimate, ...geminiBinding, facts })).authorized, false);
  assert.equal(await authority.release("gate-disable-gemini"), true);
  assert.ok(await authority.reserve("gate-disable-openai", "access-tri-1", openEstimate, undefined, "openai", "gpt-6-luna", openBinding));
  assert.equal((await authority.authorizeProviderStart({ requestId: "gate-disable-openai", userId: "access-tri-1", provider: "openai", model: "gpt-6-luna", estimateUsd: openEstimate, ...openBinding, facts })).authorized, true);
}

// Cap exhaustion: provider daily cap stops new reservations.
{
  const { authority, status } = await activatedAuthority();
  const binding = bindingFor(status, "openai", "gpt-6-luna");
  const estimateUsd = maxReservedCostUsd("gpt-6-luna", 8000, 2000);
  let count = 0;
  while (await authority.reserve(`gate-cap-${count}`, "access-tri-1",
    estimateUsd, undefined, "openai", "gpt-6-luna", binding)) count++;
  assert.ok(count > 100 && count < 200);
  assert.equal(await authority.reserve("gate-cap-final", "access-tri-1",
    estimateUsd, undefined, "openai", "gpt-6-luna", binding), null);
}

// Finish reasons and follow-up affinity.
assert.equal(classifyFinishReason("length"), "length");
assert.equal(classifyFinishReason("max_tokens"), "length");
assert.equal(classifyFinishReason("content_filter"), "safety");
assert.equal(classifyFinishReason("usage-missing"), "protocol");
assert.equal(classifyFinishReason("mystery"), "unknown");
assert.equal(classifyFinishReason(undefined), "unknown");
assert.equal(classifyTriRoute("Hãy viết tiếp", "", "openai").provider, "openai");
assert.equal(classifyTriRoute("Sửa lỗi TypeScript này", "", "google-gemini").provider, "openai");
const coreApi = ((await import("../public/assets/tri-chat-core.js" as any)).default) as any;
for (const [reason, expected] of [
  ["length", "truncated"], ["content_filter", "incomplete"],
  ["unknown", "incomplete"], ["usage-missing", "incomplete"],
  ["stop", "completed"],
] as const) {
  const state = coreApi.createSseState();
  coreApi.applySseEvent(state, "meta", JSON.stringify({ requestId: `r-${reason}` }));
  coreApi.applySseEvent(state, "done", JSON.stringify({
    requestId: `r-${reason}`,
    state: expected, finishReason: reason,
  }));
  coreApi.applySseEvent(state, "settlement", JSON.stringify({
    requestId: `r-${reason}`, settlement: "SETTLED",
    usage: { finishReason: reason },
  }));
  assert.equal(coreApi.finishSse(state).status, expected);
}

// Runtime Simulation: concurrent, timeout, cancel, late cancel,
// STOP blocks and RESUME approval path remains fail-closed in core.
const principal = {
  userId: "tri-user", email: "tri@example.com", role: "tri-operator" as const,
  synthetic: false as const, authMethod: "cloudflare-access-jwt" as const,
};
function simulationGateway(provider: any, timeoutMs = 1000) {
  const storage = new SimulationStorage();
  const authority = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 0, monthlyCapUsd: 0,
  });
  let checkpoint: any = null;
  const gateway = new IntegratedTriGateway({
    authority, provider,
    route: { provider: "simulation", model: "simulation", priceModel: "mock" },
    authenticateOverride: async () => principal,
    checkpointSecret: "simulation-checkpoint-secret",
    checkpointStore: {
      async get() { return checkpoint; },
      async put(value: any) { checkpoint = value; },
    },
    environment: "preview", timeoutMs,
  });
  return { gateway, authority, storage };
}
const host = "feature-tri-brain-layer01.tri-fun-rich.pages.dev";
const context = { environment: "preview", deployment: "tri-fun-rich-preview" };
async function drain(stream?: AsyncGenerator<string>) {
  let out = "";
  if (stream) for await (const chunk of stream) out += chunk;
  return out;
}
{
  const provider = createSimulationProvider({ chunks: ["A", "B"], delayMs: 80 });
  const { gateway } = simulationGateway(provider);
  const first = await gateway.handleChat(host, new Headers(), {
    message: "Câu mô phỏng một", idempotencyKey: "gate-concurrent-1",
  }, undefined, context);
  assert.equal(first.status, 200);
  const second = await gateway.handleChat(host, new Headers(), {
    message: "Câu mô phỏng hai", idempotencyKey: "gate-concurrent-2",
  }, undefined, context);
  assert.equal(second.status, 429);
  assert.match(await drain(first.stream), /AB|Simulation|Mô phỏng/);
  if (first.cancel) first.cancel(); // late cancel is harmless after completion
  assert.equal(first.getState!()?.request, "COMPLETED");
}
{
  const provider = createSimulationProvider({ chunks: ["A", "B"], delayMs: 100 });
  const { gateway, authority } = simulationGateway(provider, 20);
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Câu mô phỏng timeout", idempotencyKey: "gate-timeout-1",
  }, undefined, context);
  await assert.rejects(() => drain(result.stream), /provider-timeout/);
  assert.equal(result.getState!()?.settlement, "PENDING_RECONCILIATION");
  assert.equal(Object.values((await authority.snapshot()).reservations)[0].state,
    "uncertain");
}
{
  const provider = createSimulationProvider({ chunks: ["A", "B"], delayMs: 100 });
  const { gateway, authority } = simulationGateway(provider);
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Câu mô phỏng hủy", idempotencyKey: "gate-cancel-1",
  }, undefined, context);
  const iterator = result.stream![Symbol.asyncIterator]();
  await iterator.next();
  if (result.cancel) result.cancel();
  await iterator.next().catch(() => undefined);
  assert.equal(Object.values((await authority.snapshot()).reservations)[0].state,
    "uncertain");
}
{
  const { gateway, authority } = simulationGateway(createSimulationProvider());
  await authority.setEmergencyStop(true, "operator-stop");
  const stopped = await gateway.handleChat(host, new Headers(), {
    message: "Câu mô phỏng khi dừng", idempotencyKey: "gate-stop-1",
  }, undefined, context);
  assert.equal(stopped.status, 503);
  assert.equal((await authority.emergency()).state, "STOPPED");
  assert.equal((await authority.setEmergencyStop(false, "operator-stop")).state,
    "STOPPED");
}

console.log("brain-gateab-runtime: START-ONCE, ANGEL atomic quota, overrun lock, expiry, cap, finish reasons, follow-up, concurrent, timeout, cancel and STOP tests passed");
