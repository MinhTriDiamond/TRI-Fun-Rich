// TRI Brain Private Preview Setup regression tests (28/12/2026).
// Fake provider, model budget 0 USD, no real key or paid resource.
import assert from "node:assert";
import {
  TriBrainCheckpointDurableObject,
  TriBrainDurableStateCore,
  TriBrainStateDurableObject,
  maxCallCostUsd,
  verifySystemInstructionsApproval,
  type DurableStorage,
} from "../src/brain/layer2a.ts";
import { IntegratedTriGateway } from "../src/brain/integration.ts";
import { createFakeProvider } from "../src/brain/provider.ts";
import {
  SYSTEM_INSTRUCTIONS_SHA256,
  SYSTEM_INSTRUCTIONS_VERSION,
} from "../src/brain/gateway.ts";
import { selectFallback, DEFAULT_BRAIN_CONTROL } from "../src/brain/admin-control.ts";

const PREVIEW = "feature-tri-brain-layer01.tri-fun-rich.pages.dev";
const CTX = { environment: "preview", deployment: "tri-fun-rich-preview" };
const principal = {
  userId: "access-tri-1", email: "tri@example.com",
  role: "tri-operator" as const, synthetic: false as const,
  authMethod: "cloudflare-access-jwt" as const,
};
class FakeStorage implements DurableStorage {
  map = new Map<string, unknown>();
  failPut = false;
  async get<T>(key: string) {
    const v = this.map.get(key);
    return v === undefined ? undefined : structuredClone(v) as T;
  }
  async put<T>(key: string, value: T) {
    if (this.failPut) throw new Error("storage-disconnect");
    this.map.set(key, structuredClone(value));
  }
}
let seq = 0;
const key = () => `private-preview-${++seq}-abcdefgh`;
function checkpointBox() {
  let value: any = null;
  return {
    get value() { return value; },
    store: {
      async get() { return value; },
      async put(cp: any) { value = cp; },
    },
  };
}
function gateway(authority: TriBrainDurableStateCore, extra: any = {}) {
  const box = checkpointBox();
  return {
    box,
    gateway: new IntegratedTriGateway({
      authority,
      provider: createFakeProvider(),
      route: { provider: "fake", model: "fake", priceModel: "mock" },
      authenticateOverride: async () => principal,
      checkpointSecret: "checkpoint-secret",
      checkpointStore: box.store,
      ...extra,
    }),
  };
}

// Fallback hard lock and bound System Instructions approval.
assert.equal(selectFallback({ ...DEFAULT_BRAIN_CONTROL, fallbackEnabled: true },
  DEFAULT_BRAIN_CONTROL.models[0]), null);
const approval = {
  approvalId: "instructions-v4", approvedBySubject: "access-tri-1",
  approvedByEmail: "tri@example.com", environment: "preview",
  provider: "meta-model-api", model: "muse-spark-1.3",
  instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
  instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
  dailyCapUsd: 0.5, monthlyCapUsd: 10,
  expiresAtUtc: new Date(Date.now() + 600_000).toISOString(),
};
assert.equal(verifySystemInstructionsApproval(approval, {
  environment: "preview", provider: "meta-model-api",
  model: "muse-spark-1.3", dailyCapUsd: 0.5, monthlyCapUsd: 10,
}), true);
assert.equal(verifySystemInstructionsApproval(
  { ...approval, instructionsSha256: "0".repeat(64) },
  { environment: "preview", provider: "meta-model-api",
    model: "muse-spark-1.3", dailyCapUsd: 0.5, monthlyCapUsd: 10 },
), false, "old boolean-style approval cannot bless changed instructions");
assert.equal(verifySystemInstructionsApproval(approval, {
  environment: "production", provider: "meta-model-api",
  model: "muse-spark-1.3", dailyCapUsd: 0.5, monthlyCapUsd: 10,
}), false);

// Checkpoint missing/failing refuses before provider.
{
  const authority = new TriBrainDurableStateCore(new FakeStorage());
  const missing = new IntegratedTriGateway({
    authority, provider: createFakeProvider(),
    route: { provider: "fake", model: "fake", priceModel: "mock" },
    authenticateOverride: async () => principal,
  });
  const denied = await missing.handleChat(PREVIEW, new Headers(), {
    message: "hello", idempotencyKey: key(),
  }, undefined, CTX);
  assert.equal(denied.status, 503);
  assert.equal(denied.body?.reason, "audit-checkpoint-required");
  assert.equal(missing.providerCalls, 0);

  const failing = gateway(authority, {
    checkpointStore: {
      async get() { return null; },
      async put() { throw new Error("checkpoint-disconnect"); },
    },
  }).gateway;
  const result = await failing.handleChat(PREVIEW, new Headers(), {
    message: "hello", idempotencyKey: key(),
  }, undefined, CTX);
  assert.equal(result.status, 200);
  await assert.rejects(async () => {
    for await (const _ of result.stream!) { /* must not emit */ }
  }, /checkpoint-disconnect/);
  assert.equal(failing.providerCalls, 0, "audit failure stops provider");
}

// Reserve uses full approved maximum for a priced route.
{
  const storage = new FakeStorage();
  const authority = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 1, monthlyCapUsd: 10,
  });
  const provider = {
    name: "meta-model-api", model: "muse-spark-1.3",
    async *streamEvents() {
      yield { type: "delta" as const, text: "ok" };
      yield { type: "usage" as const, usage: {
        inputTokens: 10, outputTokens: 2, billableTokens: 12,
        providerRequestId: "fake-priced", finishReason: "stop",
        settlement: "SETTLED" as const,
      } };
    },
  };
  const box = checkpointBox();
  const gw = new IntegratedTriGateway({
    authority, provider: provider as any,
    route: { provider: "meta-model-api", model: "muse-spark-1.3",
      priceModel: "muse-spark-1.3" },
    authenticateOverride: async () => principal,
    checkpointSecret: "checkpoint-secret", checkpointStore: box.store,
  });
  const result = await gw.handleChat(PREVIEW, new Headers(), {
    message: "hi", model: "muse-spark-1.3", idempotencyKey: key(),
  }, undefined, CTX);
  for await (const _ of result.stream!) { /* drain */ }
  const reservation = Object.values((await authority.snapshot()).reservations)[0];
  assert.equal(reservation.estimateUsd,
    maxCallCostUsd("muse-spark-1.3", 8000, 2000));
  assert.equal(reservation.state, "settled");
}

// Restart, concurrency, disconnect and settlement states.
{
  const storage = new FakeStorage();
  const first = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 1, monthlyCapUsd: 10,
  });
  const claims = await Promise.all([
    first.claimExecution("request-a"), first.claimExecution("request-b"),
  ]);
  assert.deepEqual([...claims].sort(), [false, true], "one global execution");
  assert.ok(await first.reserve("request-a", principal.userId, 0.01));
  const restarted = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 0, monthlyCapUsd: 0,
  });
  let snap = await restarted.snapshot();
  assert.equal(snap.activeRequestId, claims[0] ? "request-a" : "request-b");
  assert.equal(snap.reservations["request-a"].state, "held");
  assert.equal(await restarted.markUncertain("request-a"), true);
  snap = await restarted.snapshot();
  assert.equal(snap.reservations["request-a"].state, "uncertain",
    "provider-sent disconnect never auto-releases");
  assert.ok(await restarted.reconcile("request-a", 0.02));
  assert.equal((await restarted.snapshot()).reservations["request-a"].state,
    "settled");
  storage.failPut = true;
  await assert.rejects(() => restarted.reserve("request-c", principal.userId, 0),
    /storage-disconnect/, "durable disconnect fails closed");
  storage.failPut = false;
  assert.equal((await restarted.snapshot()).reservations["request-c"], undefined);
}

// Separate checkpoint Durable Object and strict emergency boolean.
{
  const stateObject = new TriBrainStateDurableObject(
    { storage: new FakeStorage() }, { TRI_BRAIN_INTERNAL_TOKEN: "internal" },
  );
  const bad = await stateObject.fetch(new Request(
    "https://state/emergency-stop",
    { method: "POST", headers: { "x-tri-internal-token": "internal",
        "content-type": "application/json" }, body: "{}" },
  ));
  assert.equal(bad.status, 400, "missing stopped never resumes");
  const checkpointObject = new TriBrainCheckpointDurableObject(
    { storage: new FakeStorage() }, { TRI_BRAIN_INTERNAL_TOKEN: "internal" },
  );
  const put = await checkpointObject.fetch(new Request(
    "https://checkpoint/checkpoint-put",
    { method: "POST", headers: { "x-tri-internal-token": "internal",
        "content-type": "application/json" },
      body: JSON.stringify({ seq: 1, lastHash: "abc",
        instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION, signature: "sig" }) },
  ));
  assert.equal(put.status, 200);
  const get = await checkpointObject.fetch(new Request(
    "https://checkpoint/checkpoint-get",
    { headers: { "x-tri-internal-token": "internal" } },
  ));
  assert.equal((await get.json() as any).value.seq, 1);
}

console.log("brain-private-preview: fallback lock, bound approvals, mandatory checkpoint, max reserve, restart/disconnect/concurrency/settlement tests passed");
