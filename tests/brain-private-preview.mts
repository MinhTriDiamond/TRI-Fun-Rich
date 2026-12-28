// TRI Brain Private Preview Setup regression tests (28/12/2026).
// Simulation provider, model budget 0 USD, no real key or paid resource.
import assert from "node:assert";
import {
  TriBrainCheckpointDurableObject,
  TriBrainDurableStateCore,
  TriBrainStateDurableObject,
  maxCallCostUsd,
  verifySystemInstructionsApproval,
  type DurableStorage,
} from "../src/brain/layer2a.ts";
import {
  IntegratedTriGateway,
  recoverAuditCheckpoint,
  writeAuditCheckpoint,
} from "../src/brain/integration.ts";
import { createSimulationProvider } from "../src/brain/provider.ts";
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
class SimulationStorage implements DurableStorage {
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
      provider: createSimulationProvider(),
      route: { provider: "simulation", model: "simulation", priceModel: "mock" },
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
  budgetVersion: 1, budgetApprovalId: "budget-v1-test",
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
assert.equal(verifySystemInstructionsApproval(approval, {
  environment: "preview", provider: "meta-model-api",
  model: "muse-spark-1.3", dailyCapUsd: 0.5, monthlyCapUsd: 10,
  budgetVersion: 1, budgetApprovalId: "budget-v1-test",
}), true, "approval matches exact Durable budget");
assert.equal(verifySystemInstructionsApproval(approval, {
  environment: "preview", provider: "meta-model-api",
  model: "muse-spark-1.3", dailyCapUsd: 0.25, monthlyCapUsd: 10,
  budgetVersion: 2, budgetApprovalId: "budget-v2-test",
}), false, "environment caps cannot override Durable budget approval");

// Checkpoint missing/failing refuses before provider.
{
  const authority = new TriBrainDurableStateCore(new SimulationStorage());
  const missing = new IntegratedTriGateway({
    authority, provider: createSimulationProvider(),
    route: { provider: "simulation", model: "simulation", priceModel: "mock" },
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
  assert.equal(result.status, 503);
  assert.equal(result.body?.reason, "audit-checkpoint-unavailable");
  assert.equal(failing.providerCalls, 0, "audit failure stops provider");
}

// Reserve uses full approved maximum for a priced route.
{
  const storage = new SimulationStorage();
  const authority = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 1, monthlyCapUsd: 10,
  });
  const provider = {
    name: "meta-model-api", model: "muse-spark-1.3",
    async *streamEvents() {
      yield { type: "delta" as const, text: "ok" };
      yield { type: "usage" as const, usage: {
        inputTokens: 10, outputTokens: 2, billableTokens: 12,
        providerRequestId: "simulation-priced", finishReason: "stop",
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
    environment: "preview",
    systemInstructionsApproval: {
      ...approval, dailyCapUsd: 1, monthlyCapUsd: 10,
      budgetVersion: 1, budgetApprovalId: "layer-2a-budget-zero",
    },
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
  const storage = new SimulationStorage();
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
    { storage: new SimulationStorage() }, { TRI_BRAIN_INTERNAL_TOKEN: "internal" },
  );
  const bad = await stateObject.fetch(new Request(
    "https://state/emergency-stop",
    { method: "POST", headers: { "x-tri-internal-token": "internal",
        "content-type": "application/json" }, body: "{}" },
  ));
  assert.equal(bad.status, 400, "missing stopped never resumes");
  const checkpointObject = new TriBrainCheckpointDurableObject(
    { storage: new SimulationStorage() }, { TRI_BRAIN_INTERNAL_TOKEN: "internal" },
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

// Checkpoint monotonicity, same-seq conflict, idempotent retry and
// concurrent writers in the separate checkpoint authority.
{
  const object = new TriBrainCheckpointDurableObject(
    { storage: new SimulationStorage() }, { TRI_BRAIN_INTERNAL_TOKEN: "internal" },
  );
  const put = (seq: number, hash: string) => object.fetch(new Request(
    "https://checkpoint/checkpoint-put",
    { method: "POST", headers: { "x-tri-internal-token": "internal",
        "content-type": "application/json" },
      body: JSON.stringify({ seq, lastHash: hash,
        instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
        signature: `sig-${hash}` }) },
  ));
  assert.equal((await put(2, "hash-2")).status, 200);
  assert.equal((await put(2, "hash-2")).status, 200, "identical retry idempotent");
  assert.equal((await put(2, "hash-other")).status, 409, "same seq conflict");
  assert.equal((await put(1, "hash-1")).status, 409, "regression rejected");
  const concurrent = await Promise.all([put(4, "hash-4"), put(3, "hash-3")]);
  assert.deepEqual(concurrent.map((r) => r.status).sort(), [200, 409]);
  const get = await object.fetch(new Request(
    "https://checkpoint/checkpoint-get",
    { headers: { "x-tri-internal-token": "internal" } },
  ));
  assert.equal((await get.json() as any).value.seq, 4);
}

// Checkpoint recovery: lagging signed prefix advances; missing
// checkpoint over a non-empty audit fails closed; one transient put
// failure after audit append recovers by bounded retry/readback.
{
  const authority = new TriBrainDurableStateCore(new SimulationStorage());
  const box = checkpointBox();
  await recoverAuditCheckpoint(authority, box.store, "checkpoint-secret");
  assert.equal(box.value.seq, 0);
  await authority.appendAudit({
    requestId: "recovery-1", userId: principal.userId, action: "chat",
    model: "simulation", decision: "allow", reason: "integrated-chat-started",
  });
  await recoverAuditCheckpoint(authority, box.store, "checkpoint-secret");
  assert.equal(box.value.seq, 1, "lagging verified prefix advances");

  const missing = checkpointBox();
  await assert.rejects(
    () => recoverAuditCheckpoint(authority, missing.store, "checkpoint-secret"),
    /audit-checkpoint-missing/,
  );

  await authority.appendAudit({
    requestId: "recovery-2", userId: principal.userId, action: "chat",
    model: "simulation", decision: "allow", reason: "integrated-chat-completed",
  });
  let attempts = 0;
  const flaky = {
    async get() { return box.value; },
    async put(cp: any) {
      attempts += 1;
      if (attempts === 1) throw new Error("checkpoint-disconnect");
      box.store.put(cp);
    },
  };
  await writeAuditCheckpoint(authority, flaky, "checkpoint-secret");
  assert.equal(attempts, 2);
  assert.equal(box.value.seq, 2);
}

// Approved checkpoint-secret rotation re-signs only an exact verified
// hash-chain prefix. Without server-side approval, or with a hash
// mismatch, recovery remains fail closed.
{
  const authority = new TriBrainDurableStateCore(new SimulationStorage());
  await authority.appendAudit({
    requestId: "rotation-1", userId: principal.userId, action: "chat",
    model: "simulation", decision: "allow", reason: "integrated-chat-started",
  });
  const checkpointObject = new TriBrainCheckpointDurableObject(
    { storage: new SimulationStorage() }, { TRI_BRAIN_INTERNAL_TOKEN: "internal" },
  );
  const store = {
    async get() {
      const response = await checkpointObject.fetch(new Request(
        "https://checkpoint/checkpoint-get",
        { headers: { "x-tri-internal-token": "internal" } },
      ));
      return (await response.json() as any).value;
    },
    async put(cp: any, options?: { rotateSignature?: boolean }) {
      const response = await checkpointObject.fetch(new Request(
        "https://checkpoint/checkpoint-put",
        { method: "POST", headers: { "x-tri-internal-token": "internal",
            "content-type": "application/json" },
          body: JSON.stringify({
            ...cp, rotateSignature: options?.rotateSignature === true,
          }) },
      ));
      if (!response.ok) throw new Error("checkpoint-conflict");
    },
  };
  await store.put(await authority.auditCheckpoint("old-checkpoint-secret"));
  await assert.rejects(
    () => recoverAuditCheckpoint(authority, store, "new-checkpoint-secret"),
    /audit-checkpoint-invalid/,
    "rotation is never implicit",
  );
  await recoverAuditCheckpoint(authority, store, "new-checkpoint-secret", {
    allowSecretRotation: true,
  });
  const rotated = await store.get();
  assert.equal(rotated.seq, 1);
  assert.equal(
    await authority.verifyAuditPrefix(rotated, "new-checkpoint-secret"),
    true,
    "approved rotation re-signs exact checkpoint",
  );

  const tampered = checkpointBox();
  tampered.store.put({ ...rotated, lastHash: "tampered-hash" });
  await assert.rejects(
    () => recoverAuditCheckpoint(
      authority, tampered.store, "another-secret",
      { allowSecretRotation: true },
    ),
    /audit-checkpoint-invalid/,
    "rotation cannot bless a hash mismatch",
  );
}

// STOP always locks despite checkpoint failure; RESUME fail closed, RESUMING lock
// and does not consume approval until checkpoint recovery succeeds.
{
  const authority = new TriBrainDurableStateCore(new SimulationStorage());
  const noCheckpoint = new IntegratedTriGateway({
    authority, provider: createSimulationProvider(),
    route: { provider: "simulation", model: "simulation", priceModel: "mock" },
  });
  const stopped = await noCheckpoint.adminEmergencyStop(
    principal, true, "operator-stop",
  );
  assert.equal(stopped.ok, true);
  assert.equal(stopped.auditCheckpoint, "pending-recovery");
  assert.equal((await authority.emergency()).stopped, true);

  await authority.createApproval({
    id: "resume-after-checkpoint", scope: "emergency-resume",
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "preview",
    expiresAtUtc: new Date(Date.now() + 600_000).toISOString(),
  });
  const box = checkpointBox();
  // Seed the checkpoint for audit written by STOP, then make recovery
  // fail once by returning a signed checkpoint ahead of audit.
  box.store.put(await authority.auditCheckpoint("checkpoint-secret"));
  const valid = box.value;
  let broken = true;
  const store = {
    async get() {
      return broken ? { ...valid, seq: valid.seq + 1 } : box.value;
    },
    async put(cp: any) { box.store.put(cp); },
  };
  const gateway = new IntegratedTriGateway({
    authority, provider: createSimulationProvider(),
    route: { provider: "simulation", model: "simulation", priceModel: "mock" },
    checkpointSecret: "checkpoint-secret", checkpointStore: store,
  });
  const deniedResume = await gateway.adminEmergencyStop(
    principal, false, "operator-stop",
    { approvalId: "resume-after-checkpoint", environment: "preview",
      confirmResume: true },
  );
  assert.equal(deniedResume.ok, false);
  assert.equal((await authority.emergency()).stopped, true);
  broken = false;
  const resumed = await gateway.adminEmergencyStop(
    principal, false, "operator-stop",
    { approvalId: "resume-after-checkpoint", environment: "preview",
      confirmResume: true },
  );
  assert.equal(resumed.ok, true, "approval was not consumed by failed recovery");
  assert.equal((await authority.emergency()).stopped, false);

  // If checkpoint write fails after RESUME state flips, gateway
  // immediately re-stops instead of leaving execution open.
  await authority.setEmergencyStop(true, "operator-stop");
  await authority.appendAudit({
    requestId: "resume-fail-seed", userId: principal.userId,
    action: "emergency-stop", model: "simulation", decision: "deny",
    reason: "emergency-stop",
  });
  box.store.put(await authority.auditCheckpoint("checkpoint-secret"));
  await authority.createApproval({
    id: "resume-write-fails", scope: "emergency-resume",
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "preview",
    expiresAtUtc: new Date(Date.now() + 600_000).toISOString(),
  });
  const failingWrite = new IntegratedTriGateway({
    authority, provider: createSimulationProvider(),
    route: { provider: "simulation", model: "simulation", priceModel: "mock" },
    checkpointSecret: "checkpoint-secret",
    checkpointStore: {
      async get() { return box.value; },
      async put() { throw new Error("checkpoint-disconnect"); },
    },
  });
  const failedResume = await failingWrite.adminEmergencyStop(
    principal, false, "operator-stop",
    { approvalId: "resume-write-fails", environment: "preview",
      confirmResume: true },
  );
  assert.equal(failedResume.ok, false);
  assert.equal((await authority.emergency()).stopped, true,
    "resume audit/checkpoint failure re-stops");
}


// RESUMING is a durable execution lock: while audit/checkpoint write
// is in flight, emergency remains stopped, execution claim and reserve
// are denied, and a legacy direct setEmergencyStop(false) cannot open.
{
  const authority = new TriBrainDurableStateCore(new SimulationStorage());
  await authority.setEmergencyStop(true, "operator-stop");
  assert.equal((await authority.setEmergencyStop(false, "operator-stop")).state, "STOPPED");
  await authority.appendAudit({
    requestId: "resuming-seed", userId: principal.userId,
    action: "emergency-stop", model: "simulation", decision: "deny",
    reason: "emergency-stop",
  });
  const box = checkpointBox();
  box.store.put(await authority.auditCheckpoint("checkpoint-secret"));
  await authority.createApproval({
    id: "resume-lock-window", scope: "emergency-resume",
    approvedBySubject: principal.userId, approvedByEmail: principal.email,
    environment: "preview",
    expiresAtUtc: new Date(Date.now() + 600_000).toISOString(),
  });
  let observed: any = null;
  const gateway = new IntegratedTriGateway({
    authority, provider: createSimulationProvider(),
    route: { provider: "simulation", model: "simulation", priceModel: "mock" },
    checkpointSecret: "checkpoint-secret",
    checkpointStore: {
      async get() { return box.value; },
      async put(cp: any) {
        observed = {
          emergency: await authority.emergency(),
          claim: await authority.claimExecution("provider-during-resuming"),
          reserve: await authority.reserve("provider-during-resuming", principal.userId, 0),
          directOpen: await authority.setEmergencyStop(false, "operator-stop"),
        };
        box.store.put(cp);
      },
    },
  });
  const resumed = await gateway.adminEmergencyStop(
    principal, false, "operator-stop",
    { approvalId: "resume-lock-window", environment: "preview", confirmResume: true },
  );
  assert.equal(resumed.ok, true);
  assert.equal(observed.emergency.state, "RESUMING");
  assert.equal(observed.emergency.stopped, true);
  assert.equal(observed.claim, false, "provider execution locked during RESUMING");
  assert.equal(observed.reserve, null, "reserve locked during RESUMING");
  assert.equal(observed.directOpen.state, "RESUMING");
  const finalEmergency = await authority.emergency();
  assert.equal(finalEmergency.stopped, false);
  assert.equal(finalEmergency.state, "RUNNING");
  assert.equal(finalEmergency.resumeTransactionId, null);
  assert.ok(finalEmergency.resumeGeneration > 0);
}

// STOP intervening in RESUME invalidates old transaction; stale complete/abort
// cannot finish a newer RESUME.
{
  const authority = new TriBrainDurableStateCore(new SimulationStorage());
  await authority.setEmergencyStop(true, "operator-stop");
  for (const id of ["resume-stale-old", "resume-stale-new"]) {
    await authority.createApproval({
      id, scope: "emergency-resume", approvedBySubject: principal.userId,
      approvedByEmail: principal.email, environment: "preview",
      expiresAtUtc: new Date(Date.now() + 600_000).toISOString(),
    });
  }
  const oldResume = await authority.beginEmergencyResume({
    approvalId: "resume-stale-old", subject: principal.userId,
    email: principal.email, environment: "preview",
  });
  assert.ok(oldResume?.resumeTransactionId);
  await authority.setEmergencyStop(true, "operator-stop");
  assert.equal(await authority.completeEmergencyResume(
    oldResume.resumeTransactionId, oldResume.resumeGeneration), null);
  const newResume = await authority.beginEmergencyResume({
    approvalId: "resume-stale-new", subject: principal.userId,
    email: principal.email, environment: "preview",
  });
  assert.ok(newResume?.resumeTransactionId);
  assert.notEqual(newResume.resumeTransactionId, oldResume.resumeTransactionId);
  assert.ok(newResume.resumeGeneration > oldResume.resumeGeneration);
  assert.equal(await authority.completeEmergencyResume(
    oldResume.resumeTransactionId, oldResume.resumeGeneration), null,
    "stale RESUME cannot complete newer transaction");
  const staleAbort = await authority.abortEmergencyResume(
    oldResume.resumeTransactionId, oldResume.resumeGeneration);
  assert.equal(staleAbort.state, "RESUMING");
  assert.equal(staleAbort.resumeTransactionId, newResume.resumeTransactionId);
  const completed = await authority.completeEmergencyResume(
    newResume.resumeTransactionId, newResume.resumeGeneration);
  assert.equal(completed?.state, "RUNNING");
}

console.log("brain-private-preview: fallback lock, bound approvals, mandatory checkpoint, max reserve, restart/disconnect/concurrency/settlement tests passed");
