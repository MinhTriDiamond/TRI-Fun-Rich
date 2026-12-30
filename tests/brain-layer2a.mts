// TRI Brain Layer 2A regression tests - Mock, budget 0 USD.
// No real key, paid resource, real data, or production chat.
import assert from "node:assert";
import { generateKeyPairSync, sign } from "node:crypto";
import {
  TriIntelligenceGateway,
  SYSTEM_INSTRUCTIONS_SHA256,
  SYSTEM_INSTRUCTIONS_VERSION,
  canonicalInstructions,
  mintPreviewTestToken,
  type ProviderAdapter,
} from "../src/brain/gateway.ts";
import {
  LAYER2A_CF_AI_GATEWAY_CONFIG,
  LAYER2A_STATUS,
  TriBrainDurableStateCore,
  createMuseSparkAdapter,
  verifyCloudflareAccessJwt,
  verifyCloudflareAiGatewayConfig,
  verifyMuseSparkAdapterConfig,
  type DurableStorage,
} from "../src/brain/layer2a.ts";

assert.equal(LAYER2A_STATUS.modelBudgetUsd, 0);
assert.equal(LAYER2A_STATUS.realModelCallEnabled, false);
assert.equal(LAYER2A_STATUS.paidResourcesProvisioned, false);

// System Instructions: sole official slogan, Layer 2A context
{
  const all = canonicalInstructions();
  assert.match(all, /TENACITY · RESILIENCE · INTELLIGENCE - KIÊN TRÌ · BỀN BỈ · TRÍ TUỆ/);
  for (const retired of ["Bel" + "ieve", "Per" + "severe"])
    assert.ok(!all.includes(retired));
  assert.match(all, /Layer 2A xây nền tảng AI thật/);
  assert.match(all, /người dùng đầu tiên là Tri/);
}

// Cloudflare Access JWT: valid RS256 + allowlist only
{
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = publicKey.export({ format: "jwk" }) as any;
  jwk.kid = "test-key-1";
  const b64 = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString("base64url");
  const token = (claims: Record<string, unknown>) => {
    const head = b64({ alg: "RS256", kid: "test-key-1", typ: "JWT" });
    const body = b64(claims);
    const sig = sign("RSA-SHA256", Buffer.from(`${head}.${body}`), privateKey)
      .toString("base64url");
    return `${head}.${body}.${sig}`;
  };
  const now = Date.now();
  const claims = {
    iss: "https://fun-ecosystem.cloudflareaccess.com",
    aud: "tri-preview-aud",
    sub: "access-user-1",
    email: "tri@example.com",
    exp: Math.floor(now / 1000) + 600,
    nbf: Math.floor(now / 1000) - 10,
  };
  const config = {
    teamDomain: "fun-ecosystem.cloudflareaccess.com",
    audience: "tri-preview-aud",
    allowedEmails: ["tri@example.com"],
  };
  const headers = (t: string) => new Headers({ "cf-access-jwt-assertion": t });
  const ok = await verifyCloudflareAccessJwt(headers(token(claims)), config, [jwk], now);
  assert.equal(ok?.authMethod, "cloudflare-access-jwt");
  assert.equal(ok?.synthetic, false);
  assert.equal(
    await verifyCloudflareAccessJwt(
      headers(token({ ...claims, email: "other@example.com" })), config, [jwk], now,
    ),
    null,
  );
  assert.equal(
    await verifyCloudflareAccessJwt(
      headers(token({ ...claims, exp: Math.floor(now / 1000) - 1 })), config, [jwk], now,
    ),
    null,
  );
  const forged = token(claims).slice(0, -2) + "aa";
  assert.equal(await verifyCloudflareAccessJwt(headers(forged), config, [jwk], now), null);
  assert.equal(await verifyCloudflareAccessJwt(new Headers(), config, [jwk], now), null);
}

// Durable state: restart recovery, over-cap actual recorded + stop later
class SimulationStorage implements DurableStorage {
  map = new Map<string, unknown>();
  async get<T>(key: string) {
    const v = this.map.get(key);
    return v === undefined ? undefined : structuredClone(v) as T;
  }
  async put<T>(key: string, value: T) {
    this.map.set(key, structuredClone(value));
  }
}
{
  const storage = new SimulationStorage();
  const core = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 0.5, monthlyCapUsd: 10,
  });
  assert.ok(await core.reserve("r1", "tri", 0.4));
  const overrun = await core.settle("r1", 0.75); // actual over reservation
  assert.equal(overrun?.state, "uncertain");
  const settled = await core.reconcile("r1", 0.75); // billing evidence
  assert.equal(settled?.state, "settled");
  assert.equal(settled?.actualUsd, 0.75);
  assert.equal(settled?.overCap, true);
  assert.equal(await core.reserve("r2", "tri", 0), null); // later calls stop

  const restarted = new TriBrainDurableStateCore(storage, {
    dailyCapUsd: 0.5, monthlyCapUsd: 10,
  });
  const snap = await restarted.snapshot();
  assert.equal(snap.capBreached, true);
  assert.equal(Object.values(snap.periods)[0].spentUsd, 0.75);

  // Audit checkpoint detects tail truncation; metadata is normalized
  await restarted.appendAudit({
    requestId: "req-1", userId: "tri", action: "chat", model: "mock",
    decision: "ALLOW", reason: "chat-mock-preview",
  });
  await restarted.appendAudit({
    requestId: "req-2", userId: "tri", action: "chat", model: "mock",
    decision: "DENY", reason: "free form user content must not persist",
  });
  const checkpoint = await restarted.auditCheckpoint("test-checkpoint-secret");
  assert.equal(await restarted.verifyAudit(checkpoint, "test-checkpoint-secret"), true);
  const truncated = (await restarted.snapshot()).audit.slice(0, 1);
  assert.equal(
    await restarted.verifyAudit(checkpoint, "test-checkpoint-secret", truncated),
    false,
  );
  assert.equal(
    (await restarted.snapshot()).audit.find((e) => e.requestId === "req-2")?.reason,
    "redacted-unsafe-metadata",
  );

  // Idempotency executing/pending survives TTL; completed expires
  const t0 = Date.now();
  assert.equal((await restarted.claimIdempotency("tri", "k1", "d1", "req-a", 1000, t0)).replay, false);
  await restarted.setIdempotencyState("tri", "k1", "pending-reconciliation");
  const replay = await restarted.claimIdempotency("tri", "k1", "d1", "req-b", 1000, t0 + 5000);
  assert.equal(replay.replay, true);
  assert.equal(replay.requestId, "req-a");
  await restarted.setIdempotencyState("tri", "k1", "completed");
  const fresh = await restarted.claimIdempotency("tri", "k1", "d1", "req-c", 1000, t0 + 5000);
  assert.equal(fresh.replay, false);

  // Emergency stop persists across restart and blocks reserve
  const storage2 = new SimulationStorage();
  const core2 = new TriBrainDurableStateCore(storage2, {
    dailyCapUsd: 1, monthlyCapUsd: 10,
  });
  await core2.setEmergencyStop(true, "operator-stop");
  const core2Restarted = new TriBrainDurableStateCore(storage2, {
    dailyCapUsd: 1, monthlyCapUsd: 10,
  });
  assert.equal((await core2Restarted.snapshot()).emergency.stopped, true);
  assert.equal(await core2Restarted.reserve("rx", "tri", 0), null);
}

// Gateway: stop after chunk received, before emitting that chunk
const PREVIEW = "feature-tri-brain-layer01.tri-fun-rich.pages.dev";
const SECRET = "test-only-preview-secret-not-real";
const CTX = { environment: "preview", deployment: "tri-fun-rich-preview", authSecret: SECRET };
const auth = () => new Headers({
  authorization: `Bearer ${mintPreviewTestToken(SECRET, {
    userId: "test-tri", role: "tri-operator", expiresAtMs: Date.now() + 600_000,
  })}`,
});
let seq = 0;
const key = () => `idem-layer2a-${++seq}-abcdefgh`;
{
  let gw!: TriIntelligenceGateway;
  const provider: ProviderAdapter = {
    name: "mock", model: "mock",
    async *stream() {
      yield "visible-before-stop ";
      gw.emergency.stop("operator-stop");
      yield "must-not-emit";
    },
  };
  gw = new TriIntelligenceGateway(provider, () => {}, CTX);
  const r = await gw.handleChat(PREVIEW, auth(), {
    message: "hello", idempotencyKey: key(),
  });
  let out = "";
  for await (const chunk of r.stream!) out += chunk;
  assert.match(out, /visible-before-stop/);
  assert.ok(!out.includes("must-not-emit"));
  assert.equal(r.getState?.()?.request, "CANCELLED");
  assert.equal(r.getState?.()?.settlement, "PENDING_RECONCILIATION");
}

// Gateway: provider ignores AbortSignal and cleanup hangs.
// SSE generator ends within cleanup bound; slot retained until settle.
{
  let releaseReturn!: () => void;
  const returnGate = new Promise<void>((resolve) => { releaseReturn = resolve; });
  const provider: ProviderAdapter = {
    name: "mock", model: "mock",
    stream() {
      let first = true;
      const iterator: AsyncIterator<string> = {
        async next() {
          if (first) {
            first = false;
            return { done: false, value: "chunk " };
          }
          return new Promise<IteratorResult<string>>(() => {}); // ignores abort
        },
        async return() {
          await returnGate; // cleanup hangs until test releases it
          return { done: true, value: undefined };
        },
      };
      return {
        [Symbol.asyncIterator]() { return iterator; },
      } as AsyncGenerator<string>;
    },
  };
  const gw = new TriIntelligenceGateway(provider, () => {}, {
    ...CTX, timeoutMs: 30, cleanupTimeoutMs: 10,
  });
  const r = await gw.handleChat(PREVIEW, auth(), {
    message: "hello", idempotencyKey: key(),
  });
  const startedAt = Date.now();
  let out = "";
  let failed = false;
  try {
    for await (const chunk of r.stream!) out += chunk;
  } catch {
    failed = true;
  }
  assert.ok(Date.now() - startedAt < 1000, "cleanup must be bounded");
  assert.equal(failed, true);
  assert.match(out, /chunk/);
  assert.equal(gw.activeCount, 1, "slot retained while provider cleanup pending");
  releaseReturn();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.equal(gw.activeCount, 0, "slot freed after provider settles");
}

// Cloudflare AI Gateway config verification
{
  assert.equal(verifyCloudflareAiGatewayConfig(LAYER2A_CF_AI_GATEWAY_CONFIG).ok, true);
  const bad = {
    ...LAYER2A_CF_AI_GATEWAY_CONFIG,
    privateConversationCache: true,
    automaticFallback: true,
    unifiedBilling: true,
  };
  const result = verifyCloudflareAiGatewayConfig(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("private-cache-must-be-off"));
  assert.ok(result.errors.includes("automatic-fallback-off-in-pilot"));
}

// Muse Spark adapter: locked by default, one model, no fallback
{
  const disabled = createMuseSparkAdapter({
    enabled: false, providerApproved: false, budgetApproved: false,
    systemInstructionsApproved: false,
    providerAllowlist: ["meta-model-api"], modelAllowlist: [],
    endpointOriginAllowlist: [],
    maxInputTokens: 8000, maxOutputTokens: 2000,
  });
  await assert.rejects(async () => {
    for await (const _ of disabled.stream("hello")) { /* no output */ }
  }, /muse-spark-adapter-locked/);
  assert.equal(verifyMuseSparkAdapterConfig({
    enabled: true, providerApproved: true, budgetApproved: true,
    systemInstructionsApproved: true,
    systemInstructionsApproval: {
      approvalId: "instructions-v4-test", approvedBySubject: "access-tri-1",
      approvedByEmail: "tri@example.com", environment: "preview",
      provider: "meta-model-api", model: "muse-spark-1.3",
      instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
      instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
      dailyCapUsd: 0.5, monthlyCapUsd: 10,
      budgetVersion: 1, budgetApprovalId: "budget-v1-test",
      expiresAtUtc: new Date(Date.now() + 3600_000).toISOString(),
    },
    environment: "preview", dailyCapUsd: 0.5, monthlyCapUsd: 10,
    providerAllowlist: ["meta-model-api"], modelAllowlist: [],
    endpointOriginAllowlist: [],
    maxInputTokens: 8000, maxOutputTokens: 2000,
  }).ok, false); // key + verified model ID + endpoint required

  let calls = 0;
  const simulationFetch = async (_url: unknown, init?: RequestInit) => {
    calls += 1;
    const headers = init?.headers as Record<string, string>;
    assert.equal(headers["cf-aig-collect-log-payload"], "false");
    assert.equal(headers["cf-aig-skip-cache"], "true");
    assert.equal(headers["cf-aig-max-attempts"], "1");
    return new Response(
      'data: {"choices":[{"delta":{"content":"Xin chào"}}]}\n\ndata: [DONE]\n\n',
      { status: 200, headers: { "content-type": "text/event-stream" } },
    );
  };
  const adapter = createMuseSparkAdapter({
    enabled: true, providerApproved: true, budgetApproved: true,
    systemInstructionsApproved: true,
    systemInstructionsApproval: {
      approvalId: "instructions-v4-test", approvedBySubject: "access-tri-1",
      approvedByEmail: "tri@example.com", environment: "preview",
      provider: "meta-model-api", model: "muse-spark-1.3",
      instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
      instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
      dailyCapUsd: 0.5, monthlyCapUsd: 10,
      budgetVersion: 1, budgetApprovalId: "budget-v1-test",
      expiresAtUtc: new Date(Date.now() + 3600_000).toISOString(),
    },
    environment: "preview", dailyCapUsd: 0.5, monthlyCapUsd: 10,
    apiKey: "test-only-not-real", modelId: "verified-model-id-from-account",
    gatewayUrl: "https://gateway.example.invalid/v1/chat",
    gatewayAuthToken: "test-gateway-token",
    providerAllowlist: ["meta-model-api"],
    modelAllowlist: ["verified-model-id-from-account"],
    endpointOriginAllowlist: ["https://gateway.example.invalid"],
    maxInputTokens: 8000, maxOutputTokens: 2000,
  }, simulationFetch as typeof fetch);
  let out = "";
  for await (const chunk of adapter.stream("hello")) out += chunk;
  assert.equal(out, "Xin chào");
  assert.equal(calls, 1, "exactly one model call, no fallback");
}

console.log("brain-layer2a: Real Auth, Durable State, Audit checkpoint, Idempotency, Emergency Stop, SSE cleanup, Muse adapter, CF AI Gateway tests passed");
