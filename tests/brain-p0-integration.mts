// TRI P0 integration fixes from Angel GPT GATE A/B re-audit.
// Mocked provider fetch and Durable storage only: no provider call,
// no spend, no production state.
import assert from "node:assert";
import {
  TriBrainDurableStateCore,
  maxReservedCostUsd,
  type DurableStorage,
} from "../src/brain/layer2a.ts";
import { IntegratedTriGateway, recoverAuditCheckpoint } from "../src/brain/integration.ts";
import {
  createAngelAiProvider,
  createCloudflareByokProvider,
} from "../src/brain/provider.ts";
import { environmentGuard, sha256Hex } from "../src/brain/gateway.ts";
import { capabilityFactsFromEnv, providerPackageEnvReadiness } from "../functions/api/chat.ts";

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
const principal = {
  userId: "access-tri-1", email: "tri@example.com",
  role: "tri-operator" as const, synthetic: false as const,
  authMethod: "cloudflare-access-jwt" as const,
};
const historyPartition =
  sha256Hex(`tri-history-v2\n${principal.userId}`).slice(0, 32);
const host = "feature-tri-brain-layer01.tri-fun-rich.pages.dev";
const context = { environment: "preview", deployment: "tri-fun-rich-preview" };

async function activatedAuthority() {
  const storage = new SimulationStorage();
  const authority = new TriBrainDurableStateCore(storage);
  const facts = capabilityFactsFromEnv(env, null, null);
  const activated = await authority.activateProviderPackage({
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "preview", approvalNonce: "p0integration123", facts,
  });
  assert.equal(activated.ok, true, activated.reason);
  const status = await authority.providerPackageStatus();
  return {
    storage, authority, status,
    facts: capabilityFactsFromEnv(env, null, status),
  };
}
function bindingFor(status: any, provider = "openai", model = "gpt-6-luna") {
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
async function paidGateway(authority: any, status: any, facts: any, fetchImpl: any) {
  let checkpoint: any = await authority.auditCheckpoint("simulation-checkpoint-secret");
  const openai = createCloudflareByokProvider({
    provider: "openai", gatewayBaseUrl: gatewayBase,
    gatewayAuthToken: "simulation-only", fetchImpl,
  });
  return new IntegratedTriGateway({
    authority,
    provider: createAngelAiProvider(),
    providers: { "openai/gpt-6-luna": openai },
    controlFacts: facts,
    route: { provider: "angel-ai", model: "angel-ai", priceModel: "mock" },
    authenticateOverride: async () => principal,
    checkpointSecret: "simulation-checkpoint-secret",
    checkpointStore: {
      async get() { return checkpoint; },
      async put(value: any) { checkpoint = value; },
    },
    environment: "preview",
    systemInstructionsApprovals: status.systemInstructionsApprovals,
    timeoutMs: 1000,
  });
}
async function drain(stream?: AsyncGenerator<string>) {
  let out = "";
  if (stream) for await (const chunk of stream) out += chunk;
  return out;
}
function wrapAuthority(authority: any, overrides: Record<string, any>) {
  return new Proxy(authority, {
    get(target, prop) {
      if (prop in overrides) return overrides[prop as string];
      const value = target[prop as keyof typeof target];
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

// P0-01 end to end: mocked OpenAI response has 7 unclassified billable
// tokens. Adapter preserves reason/tokens, Gateway marks Durable
// uncertain with provider lock, new reserve/start is blocked, invalid
// reconciliation does not unlock, valid evidence unlocks.
{
  const { authority, status, facts } = await activatedAuthority();
  let fetchCalls = 0;
  const fetchImpl = async () => {
    fetchCalls++;
    return Response.json({
      id: "mock-openai-unpriced-1",
      choices: [{ message: { content: "TRI trả lời mô phỏng." },
        finish_reason: "stop" }],
      usage: { prompt_tokens: 100, completion_tokens: 3, total_tokens: 110 },
    });
  };
  const gateway = await paidGateway(authority, status, facts, fetchImpl);
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Viết hàm JavaScript cộng hai số",
    model: "gpt-6-luna", idempotencyKey: "p0-unpriced-1", historyPartition,
  }, undefined, context);
  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.match(await drain(result.stream), /mô phỏng/);
  await tick();
  assert.equal(fetchCalls, 1);
  assert.equal(result.getState!()?.settlement, "PENDING_RECONCILIATION");
  assert.equal(result.getUsage!()?.reconciliationReason, "unpriced-billable");
  assert.equal(result.getUsage!()?.unclassifiedBillableTokens, 7);
  const snapshot: any = await authority.snapshot();
  const reservation = snapshot.reservations[result.requestId];
  assert.equal(reservation.state, "uncertain");
  assert.equal(reservation.reconciliationLockReason, "unpriced-billable");
  assert.equal(snapshot.providerBudgets.openai.reconciliationLocked, true);
  assert.ok(snapshot.audit.some((e: any) => e.reason === "unpriced-billable"));
  assert.ok(snapshot.audit.some(
    (e: any) => e.reason === "provider-reconciliation-lock"));
  const binding = bindingFor(status);
  const estimate = maxReservedCostUsd("gpt-6-luna", 8000, 2000);
  assert.equal(await authority.reserve("p0-blocked-reserve", principal.userId,
    estimate, undefined, "openai", "gpt-6-luna", binding), null);
  const blocked = await gateway.handleChat(host, new Headers(), {
    message: "Viết hàm JavaScript trừ hai số",
    model: "gpt-6-luna", idempotencyKey: "p0-unpriced-2", historyPartition,
  }, undefined, context);
  assert.equal(blocked.status, 402);
  assert.equal(fetchCalls, 1, "locked provider must not dispatch again");
  assert.equal(await authority.reconcile(result.requestId, Number.NaN), null);
  assert.equal(await authority.reconcile(result.requestId, -1), null);
  assert.equal(await authority.reserve("p0-still-blocked", principal.userId,
    estimate, undefined, "openai", "gpt-6-luna", binding), null);
  assert.equal((await authority.reconcile(result.requestId, 0.001) as any).state,
    "settled");
  assert.ok(await authority.reserve("p0-after-reconcile", principal.userId,
    estimate, undefined, "openai", "gpt-6-luna", binding));
  assert.equal(await authority.release("p0-after-reconcile"), true);
}

// P0-02 lost authorize response after Durable commit: no dispatch,
// no release, no SETTLED; reservation becomes uncertain.
{
  const { authority, status, facts } = await activatedAuthority();
  let fetchCalls = 0;
  const wrapped = wrapAuthority(authority, {
    authorizeProviderStart: async (input: any) => {
      const result = await authority.authorizeProviderStart(input);
      assert.equal(result.authorized, true);
      throw new Error("simulated-lost-authorize-response");
    },
  });
  const gateway = await paidGateway(wrapped, status, facts, async () => {
    fetchCalls++;
    return Response.json({});
  });
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Viết hàm JavaScript nhân hai số",
    model: "gpt-6-luna", idempotencyKey: "p0-lost-response", historyPartition,
  }, undefined, context);
  await assert.rejects(() => drain(result.stream),
    /provider-start-authorization-unknown/);
  await tick();
  assert.equal(fetchCalls, 0);
  assert.equal(result.getState!()?.request, "FAILED");
  assert.equal(result.getState!()?.settlement, "PENDING_RECONCILIATION");
  assert.equal((await authority.snapshot()).reservations[result.requestId].state,
    "uncertain");
}

// P0-02 outcome unknown and authoritative state unreadable: pending.
{
  const { authority, status, facts } = await activatedAuthority();
  let failSnapshot = false;
  const wrapped = wrapAuthority(authority, {
    authorizeProviderStart: async () => {
      failSnapshot = true;
      throw new Error("simulated-authorize-transport-failure");
    },
    snapshot: async () => {
      if (failSnapshot) throw new Error("simulated-snapshot-failure");
      return authority.snapshot();
    },
  });
  let fetchCalls = 0;
  const gateway = await paidGateway(wrapped, status, facts, async () => {
    fetchCalls++;
    return Response.json({});
  });
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Viết hàm JavaScript chia hai số",
    model: "gpt-6-luna", idempotencyKey: "p0-unknown-state", historyPartition,
  }, undefined, context);
  await assert.rejects(() => drain(result.stream),
    /provider-start-authorization-unknown/);
  assert.equal(fetchCalls, 0);
  assert.equal(result.getState!()?.settlement, "PENDING_RECONCILIATION");
  assert.equal((await authority.snapshot()).reservations[result.requestId].state,
    "held", "unknown outcome must not release or settle the hold");
}

// Explicit denial is settled only when release actually succeeds. If
// release is refused, Gateway reports pending, never false SETTLED.
{
  const { authority, status, facts } = await activatedAuthority();
  const wrapped = wrapAuthority(authority, {
    authorizeProviderStart: async (input: any) => {
      const result = await authority.authorizeProviderStart(input);
      assert.equal(result.authorized, true);
      return { authorized: false, reason: "simulated-explicit-denial" };
    },
  });
  let fetchCalls = 0;
  const gateway = await paidGateway(wrapped, status, facts, async () => {
    fetchCalls++;
    return Response.json({});
  });
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Viết hàm JavaScript lũy thừa",
    model: "gpt-6-luna", idempotencyKey: "p0-denial-release-false",
    historyPartition,
  }, undefined, context);
  await assert.rejects(() => drain(result.stream),
    /provider-start-authorization-unknown/);
  assert.equal(fetchCalls, 0);
  assert.equal(result.getState!()?.settlement, "PENDING_RECONCILIATION");
  assert.equal((await authority.snapshot()).reservations[result.requestId].state,
    "uncertain");
}

// STOP and Admin Disable landing immediately before final authorize:
// no new authorization, no dispatch, held reservation releases.
for (const mode of ["stop", "admin-disable"] as const) {
  const { storage, authority, status, facts } = await activatedAuthority();
  const wrapped = wrapAuthority(authority, {
    authorizeProviderStart: async (input: any) => {
      if (mode === "stop") {
        await authority.setEmergencyStop(true, "operator-stop");
      } else {
        const state: any = await authority.snapshot();
        state.control.providers.find(
          (item: any) => item.provider === "openai").enabled = false;
        state.control.models.find(
          (item: any) => item.model === "gpt-6-luna").enabled = false;
        storage.map.set("tri-brain-layer2a-state-v1", state);
      }
      return authority.authorizeProviderStart(input);
    },
  });
  let fetchCalls = 0;
  const gateway = await paidGateway(wrapped, status, facts, async () => {
    fetchCalls++;
    return Response.json({});
  });
  const result = await gateway.handleChat(host, new Headers(), {
    message: "Viết hàm JavaScript căn bậc hai",
    model: "gpt-6-luna", idempotencyKey: `p0-near-dispatch-${mode}`,
    historyPartition,
  }, undefined, context);
  await assert.rejects(() => drain(result.stream),
    /provider-start-not-authorized/);
  assert.equal(fetchCalls, 0);
  assert.equal(result.getState!()?.settlement, "SETTLED");
  assert.equal((await authority.snapshot()).reservations[result.requestId].state,
    "released");
}

// Restart with an authorized reservation cannot redispatch or release.
{
  const { storage, authority, status, facts } = await activatedAuthority();
  const binding = bindingFor(status);
  const estimate = maxReservedCostUsd("gpt-6-luna", 8000, 256);
  assert.ok(await authority.reserve("p0-restart-authorized", principal.userId,
    estimate, undefined, "openai", "gpt-6-luna", binding));
  const input = {
    requestId: "p0-restart-authorized", userId: principal.userId,
    provider: "openai", model: "gpt-6-luna", estimateUsd: estimate,
    ...binding, facts,
  };
  assert.equal((await authority.authorizeProviderStart(input)).authorized, true);
  await authority.releaseExecution("p0-restart-authorized");
  const restarted = new TriBrainDurableStateCore(storage);
  assert.equal((await restarted.authorizeProviderStart(input)).authorized, false);
  assert.equal(await restarted.release("p0-restart-authorized"), false);
  assert.equal((await restarted.snapshot())
    .reservations["p0-restart-authorized"].state, "upstream-authorized");
}

console.log("brain-p0-integration: unpriced propagation/lock/unlock, lost authorize response, unknown state, denial release guard, STOP/Admin near dispatch and restart tests passed");

// Production binding is exact and cannot reuse Preview environment,
// deployment or gateway slug.
assert.equal(environmentGuard("tri.fun.rich", {
  environment: "production", deployment: "tri-fun-rich-production",
}).ok, true);
assert.equal(environmentGuard("tri.fun.rich", {
  environment: "preview", deployment: "tri-fun-rich-preview",
}).ok, false);
assert.equal(environmentGuard(host, {
  environment: "production", deployment: "tri-fun-rich-production",
}).ok, false);
const productionEnv = {
  ...env,
  TRI_BRAIN_ENVIRONMENT: "production",
  TRI_BRAIN_DEPLOYMENT: "tri-fun-rich-production",
  TRI_AI_GATEWAY_BASE_URL:
    "https://gateway.ai.cloudflare.com/v1/6083e34ad429331916b93ba8a5ede81d/tri-brain-production",
};
assert.equal(providerPackageEnvReadiness(productionEnv).ready, true);
assert.equal(providerPackageEnvReadiness({
  ...productionEnv, TRI_AI_GATEWAY_BASE_URL: gatewayBase,
}).ready, false, "production cannot reuse Preview gateway");
{
  const storage = new SimulationStorage();
  const authority = new TriBrainDurableStateCore(storage);
  const facts = capabilityFactsFromEnv(productionEnv, null, null);
  const activated = await authority.activateProviderPackage({
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "production", approvalNonce: "production123456", facts,
  });
  assert.equal(activated.ok, true, activated.reason);
  assert.equal(activated.systemInstructionsApprovals["openai/gpt-6-luna"].environment,
    "production");
}
{
  const noAngelEnv = { ...productionEnv, TRI_ANGEL_AI_API_KEY: "" };
  assert.equal(providerPackageEnvReadiness(noAngelEnv).ready, true,
    "three-source package does not require ANGEL AI key");
  const storage = new SimulationStorage();
  const authority = new TriBrainDurableStateCore(storage);
  const facts = capabilityFactsFromEnv(noAngelEnv, null, null);
  assert.equal(facts.providers["angel-ai"].configured, false);
  const activated = await authority.activateProviderPackage({
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "production", approvalNonce: "production-noangel1", facts,
  });
  assert.equal(activated.ok, true, activated.reason);
  assert.equal(activated.control.providers.find(
    (p: any) => p.provider === "angel-ai")?.enabled, false);
  const muse = activated.control.models.find(
    (m: any) => m.provider === "meta-model-api" && m.model === "muse-ember-1.1");
  assert.equal(muse?.enabled, true);
  assert.equal(muse?.role, "primary");
}
console.log("brain-p0-integration production binding tests passed");

// Exact production bootstrap sequence: Admin GET with ANGEL capability
// migrates control v2 and appends audit before a checkpoint exists;
// later ANGEL capability is absent at runtime, but approved checkpoint
// recovery plus three-source activation must still succeed with Muse
// primary temporary and exact caps/no fallback.
{
  const storage = new SimulationStorage();
  const authority = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 1.5, monthlyCapUsd: 30,
  });
  const angelFacts = capabilityFactsFromEnv(productionEnv, null, null);
  const migrated = await authority.getControl(angelFacts);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.approvalId, "tri-angel-preview-approved-2026-12-29");
  let checkpoint: any = null;
  const checkpointStore = {
    async get() { return checkpoint; },
    async put(value: any) { checkpoint = value; },
  };
  await assert.rejects(
    () => recoverAuditCheckpoint(authority, checkpointStore, "checkpoint-secret"),
    /audit-checkpoint-missing/,
  );
  await recoverAuditCheckpoint(authority, checkpointStore, "checkpoint-secret", {
    allowSecretRotation: true,
  });
  assert.equal(checkpoint.seq, 1);
  const noAngelFacts = capabilityFactsFromEnv(
    { ...productionEnv, TRI_ANGEL_AI_API_KEY: "" }, null, null);
  const activated = await authority.activateProviderPackage({
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "production", approvalNonce: "production-bootstrap1",
    facts: noAngelFacts,
  });
  assert.equal(activated.ok, true, activated.reason);
  assert.equal(activated.control.version, 3);
  assert.equal(activated.control.fallbackEnabled, false);
  assert.equal(activated.budget.dailyCapUsd, 1.5);
  assert.equal(activated.budget.monthlyCapUsd, 30);
  assert.equal(activated.control.models.find(
    (m: any) => m.provider === "meta-model-api" && m.model === "muse-ember-1.1")?.role,
  "primary");
  for (const provider of ["google-gemini", "openai"]) {
    assert.equal(activated.providerBudgets[provider].dailyCapUsd, 0.5);
    assert.equal(activated.providerBudgets[provider].monthlyCapUsd, 10);
  }
}
console.log("brain-p0-integration production checkpoint bootstrap tests passed");
