// TRI Brain Layer 2A - Real AI Foundation (28/12/2026)
// Tri approved Layer 2A at model budget 0 USD, Mock Provider.
// This module is deployable foundation code and verification logic.
// It does NOT provision Cloudflare Access, Durable Objects, AI Gateway,
// secrets, paid resources, or a real model call. Layer 2B remains locked
// until audit plus Tri approval of provider, model, key, budget, scope.

import {
  CF_AI_GATEWAY_HEADERS,
  CF_AI_GATEWAY_PILOT_CONFIG,
  SYSTEM_INSTRUCTIONS_VERSION,
  hmacSha256Hex,
  sha256Hex,
  type ProviderAdapter,
} from "./gateway";

export const LAYER2A_STATUS = {
  layer: "layer-2a-real-ai-foundation",
  modelBudgetUsd: 0,
  provider: "mock",
  realModelCallEnabled: false,
  productionChatEnabled: false,
  paidResourcesProvisioned: false,
} as const;

// ---------- Real authentication: Cloudflare Access JWT ----------
// Design: a private Preview hostname sits behind a Cloudflare Access
// application. Access injects cf-access-jwt-assertion; the server must
// verify RS256 signature against the team JWKS, issuer, audience,
// expiry, subject, and an explicit allowlist. Identity headers alone
// are never trusted. No Access application is created by this code.

export interface CloudflareAccessConfig {
  teamDomain: string; // e.g. fun-ecosystem.cloudflareaccess.com
  audience: string; // Access application AUD tag
  allowedEmails: readonly string[];
  allowedSubjects?: readonly string[];
}

export interface AccessJwk {
  kty: string;
  kid?: string;
  alg?: string;
  n: string;
  e: string;
}

export interface AccessPrincipal {
  userId: string;
  email: string;
  role: "tri-operator";
  synthetic: false;
  authMethod: "cloudflare-access-jwt";
}

function b64UrlBytes(part: string): Uint8Array | null {
  try {
    const b64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}
function b64UrlJson(part: string): Record<string, unknown> | null {
  const bytes = b64UrlBytes(part);
  if (!bytes) return null;
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function verifyCloudflareAccessJwt(
  headers: Headers,
  config: CloudflareAccessConfig | undefined,
  jwks: readonly AccessJwk[] | undefined,
  nowMs = Date.now(),
): Promise<AccessPrincipal | null> {
  if (!config?.teamDomain || !config.audience || !jwks?.length) return null;
  const token = headers.get("cf-access-jwt-assertion")?.trim() ?? "";
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const header = b64UrlJson(parts[0]);
  const claims = b64UrlJson(parts[1]);
  const signature = b64UrlBytes(parts[2]);
  if (!header || !claims || !signature) return null;
  if (header.alg !== "RS256") return null;
  const jwk = jwks.find((k) => k.kty === "RSA" && (!header.kid || k.kid === header.kid));
  if (!jwk) return null;
  let verified = false;
  try {
    const key = await crypto.subtle.importKey(
      "jwk",
      { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    verified = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      signature as BufferSource,
      new TextEncoder().encode(`${parts[0]}.${parts[1]}`) as BufferSource,
    );
  } catch {
    return null;
  }
  if (!verified) return null;
  const expectedIssuer = `https://${config.teamDomain}`;
  if (claims.iss !== expectedIssuer) return null;
  const aud = claims.aud;
  const audOk = aud === config.audience ||
    (Array.isArray(aud) && aud.includes(config.audience));
  if (!audOk) return null;
  const exp = typeof claims.exp === "number" ? claims.exp : NaN;
  const nbf = typeof claims.nbf === "number" ? claims.nbf : 0;
  if (!Number.isFinite(exp) || exp * 1000 <= nowMs) return null;
  if (nbf * 1000 > nowMs + 60_000) return null;
  const sub = typeof claims.sub === "string" ? claims.sub : "";
  const email = typeof claims.email === "string" ? claims.email.toLowerCase() : "";
  if (!sub || !email) return null;
  if (!config.allowedEmails.map((e) => e.toLowerCase()).includes(email)) return null;
  if (config.allowedSubjects?.length && !config.allowedSubjects.includes(sub)) return null;
  return {
    userId: sub,
    email,
    role: "tri-operator",
    synthetic: false,
    authMethod: "cloudflare-access-jwt",
  };
}

// ---------- Durable state core for one Durable Object ----------
// One Durable Object instance is the single budget/audit/idempotency/
// emergency authority. Every mutation is serialized and persisted as
// one document before returning. In tests an in-memory storage adapter
// proves restart recovery; no Durable Object namespace is provisioned.

export interface DurableStorage {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
}

interface DurableReservation {
  id: string;
  userId: string;
  estimateUsd: number;
  actualUsd: number | null;
  state: "held" | "settled" | "uncertain" | "released";
  dayKey: string;
  monthKey: string;
  overCap: boolean;
}
interface DurableAuditEntry {
  seq: number;
  prevHash: string;
  hash: string;
  timeUtc: string;
  requestId: string;
  userId: string;
  action: string;
  model: string;
  decision: string;
  reason: string;
  instructionsVersion: string;
}
interface DurableIdempotency {
  digest: string;
  requestId: string;
  state: "executing" | "pending-reconciliation" | "completed";
  expiresAt: number;
}
interface DurableState {
  dailyCapUsd: number;
  monthlyCapUsd: number;
  capBreached: boolean;
  periods: Record<string, { heldUsd: number; spentUsd: number }>;
  reservations: Record<string, DurableReservation>;
  audit: DurableAuditEntry[];
  idempotency: Record<string, DurableIdempotency>;
  emergency: { stopped: boolean; reason: string };
}

const STATE_KEY = "tri-brain-layer2a-state-v1";
const validAmount = (n: number) => Number.isFinite(n) && n >= 0;
const periodKeys = (nowMs: number) => {
  const iso = new Date(nowMs).toISOString();
  return { dayKey: iso.slice(0, 10), monthKey: iso.slice(0, 7) };
};
const safeCode = (v: string) =>
  /^[a-z0-9][a-z0-9:._-]{0,95}$/.test(v) ? v : "redacted-unsafe-metadata";
const safeId = (v: string) =>
  /^[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(v) ? v : "redacted-unsafe-metadata";

export class TriBrainDurableStateCore {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(
    private storage: DurableStorage,
    private caps = { dailyCapUsd: 0, monthlyCapUsd: 0 },
  ) {}

  private async load(): Promise<DurableState> {
    const existing = await this.storage.get<DurableState>(STATE_KEY);
    if (existing) return existing;
    return {
      dailyCapUsd: this.caps.dailyCapUsd,
      monthlyCapUsd: this.caps.monthlyCapUsd,
      capBreached: false,
      periods: {},
      reservations: {},
      audit: [],
      idempotency: {},
      emergency: { stopped: false, reason: "" },
    };
  }
  private run<T>(fn: (state: DurableState) => T): Promise<T> {
    const task = this.queue.then(async () => {
      const state = await this.load();
      const result = fn(state);
      await this.storage.put(STATE_KEY, state);
      return result;
    });
    this.queue = task.catch(() => undefined);
    return task;
  }
  private period(state: DurableState, key: string) {
    state.periods[key] ??= { heldUsd: 0, spentUsd: 0 };
    return state.periods[key];
  }

  reserve(id: string, userId: string, estimateUsd: number, nowMs = Date.now()) {
    return this.run((state) => {
      if (state.capBreached || state.emergency.stopped) return null;
      if (!id || !validAmount(estimateUsd) || state.reservations[id]) return null;
      const { dayKey, monthKey } = periodKeys(nowMs);
      const day = this.period(state, `d:${dayKey}`);
      const month = this.period(state, `m:${monthKey}`);
      if (day.spentUsd + day.heldUsd + estimateUsd > state.dailyCapUsd) return null;
      if (month.spentUsd + month.heldUsd + estimateUsd > state.monthlyCapUsd) return null;
      const r: DurableReservation = {
        id, userId, estimateUsd, actualUsd: null, state: "held",
        dayKey, monthKey, overCap: false,
      };
      state.reservations[id] = r;
      day.heldUsd += estimateUsd;
      month.heldUsd += estimateUsd;
      return { ...r };
    });
  }

  settle(id: string, actualUsd: number) {
    return this.run((state) => {
      const r = state.reservations[id];
      if (!r || (r.state !== "held" && r.state !== "uncertain")) return null;
      if (!validAmount(actualUsd)) {
        r.state = "uncertain";
        return { ...r };
      }
      const day = this.period(state, `d:${r.dayKey}`);
      const month = this.period(state, `m:${r.monthKey}`);
      const overDaily =
        day.spentUsd + day.heldUsd - r.estimateUsd + actualUsd > state.dailyCapUsd;
      const overMonthly =
        month.spentUsd + month.heldUsd - r.estimateUsd + actualUsd > state.monthlyCapUsd;
      day.heldUsd -= r.estimateUsd;
      month.heldUsd -= r.estimateUsd;
      day.spentUsd += actualUsd;
      month.spentUsd += actualUsd;
      r.actualUsd = actualUsd;
      r.overCap = overDaily || overMonthly;
      r.state = "settled";
      if (r.overCap) state.capBreached = true;
      return { ...r };
    });
  }

  release(id: string) {
    return this.run((state) => {
      const r = state.reservations[id];
      if (!r || r.state !== "held") return false;
      this.period(state, `d:${r.dayKey}`).heldUsd -= r.estimateUsd;
      this.period(state, `m:${r.monthKey}`).heldUsd -= r.estimateUsd;
      r.state = "released";
      return true;
    });
  }

  appendAudit(input: {
    requestId: string; userId: string; action: string; model: string;
    decision: string; reason: string;
  }) {
    return this.run((state) => {
      const prevHash = state.audit.length ? state.audit[state.audit.length - 1].hash : "genesis";
      const base = {
        seq: state.audit.length + 1,
        prevHash,
        timeUtc: new Date().toISOString(),
        requestId: safeId(input.requestId),
        userId: safeId(input.userId),
        action: safeCode(input.action),
        model: safeCode(input.model),
        decision: safeCode(input.decision.toLowerCase()),
        reason: safeCode(input.reason),
        instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
      };
      const entry = { ...base, hash: sha256Hex(prevHash + "\n" + JSON.stringify(base)) };
      state.audit.push(entry);
      return { ...entry };
    });
  }

  auditCheckpoint(secret: string) {
    return this.run((state) => {
      if (!secret) throw new Error("audit-checkpoint-secret-required");
      const last = state.audit[state.audit.length - 1];
      const seq = last?.seq ?? 0;
      const lastHash = last?.hash ?? "genesis";
      return {
        seq,
        lastHash,
        instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
        signature: hmacSha256Hex(secret, `${seq}\n${lastHash}\n${SYSTEM_INSTRUCTIONS_VERSION}`),
      };
    });
  }

  verifyAudit(
    checkpoint?: { seq: number; lastHash: string; instructionsVersion: string; signature: string },
    secret?: string,
    supplied?: DurableAuditEntry[],
  ) {
    return this.run((state) => {
      const entries = supplied ?? state.audit;
      let prev = "genesis";
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        if (e.seq !== i + 1 || e.prevHash !== prev) return false;
        const { hash, ...base } = e;
        if (sha256Hex(e.prevHash + "\n" + JSON.stringify(base)) !== hash) return false;
        prev = e.hash;
      }
      if (checkpoint) {
        if (!secret || entries.length !== checkpoint.seq) return false;
        if (prev !== checkpoint.lastHash) return false;
        const expected = hmacSha256Hex(
          secret,
          `${checkpoint.seq}\n${checkpoint.lastHash}\n${checkpoint.instructionsVersion}`,
        );
        if (expected !== checkpoint.signature) return false;
      }
      return true;
    });
  }

  claimIdempotency(
    userId: string,
    key: string,
    digest: string,
    requestId: string,
    ttlMs: number,
    nowMs = Date.now(),
  ) {
    return this.run((state) => {
      for (const [k, v] of Object.entries(state.idempotency)) {
        if (v.state === "completed" && v.expiresAt <= nowMs) delete state.idempotency[k];
      }
      const mapKey = `${userId}\n${key}`;
      const prior = state.idempotency[mapKey];
      if (prior) {
        return prior.digest === digest
          ? { ok: true, replay: true, requestId: prior.requestId, state: prior.state }
          : { ok: false, replay: false, requestId: prior.requestId, state: prior.state };
      }
      state.idempotency[mapKey] = {
        digest, requestId, state: "executing", expiresAt: nowMs + ttlMs,
      };
      return { ok: true, replay: false, requestId, state: "executing" as const };
    });
  }

  setIdempotencyState(
    userId: string,
    key: string,
    next: DurableIdempotency["state"],
  ) {
    return this.run((state) => {
      const entry = state.idempotency[`${userId}\n${key}`];
      if (!entry) return false;
      entry.state = next;
      return true;
    });
  }

  setEmergencyStop(stopped: boolean, reason = "") {
    return this.run((state) => {
      state.emergency = { stopped, reason: safeCode(reason || "operator-stop") };
      return { ...state.emergency };
    });
  }

  snapshot() {
    return this.run((state) => JSON.parse(JSON.stringify(state)) as DurableState);
  }
}

// Durable Object wrapper. Binding is intentionally NOT provisioned in
// Layer 2A. When Tri approves infrastructure, bind one namespace and
// route all budget/audit/idempotency/emergency mutations through it.
export class TriBrainStateDurableObject {
  private core: TriBrainDurableStateCore;
  constructor(state: { storage: DurableStorage }, env: Record<string, string | undefined> = {}) {
    this.core = new TriBrainDurableStateCore(state.storage, {
      dailyCapUsd: Number(env.TRI_DAILY_BUDGET_USD ?? 0) || 0,
      monthlyCapUsd: Number(env.TRI_MONTHLY_BUDGET_USD ?? 0) || 0,
    });
  }
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    const body = request.method === "POST"
      ? await request.json().catch(() => ({})) as Record<string, unknown>
      : {};
    if (path === "/snapshot") return Response.json(await this.core.snapshot());
    if (path === "/emergency-stop") {
      return Response.json(await this.core.setEmergencyStop(
        body.stopped === true,
        String(body.reason ?? "operator-stop"),
      ));
    }
    return Response.json({ ok: false, reason: "unknown-durable-route" }, { status: 404 });
  }
}

// ---------- Cloudflare AI Gateway configuration verification ----------
export interface CloudflareAiGatewayConfig {
  gatewayId?: string;
  gatewayAuthentication: boolean;
  privateConversationCache: boolean;
  publicResponseCache: boolean;
  promptResponseLogging: boolean;
  metadataLogging: string;
  automaticRetry: boolean;
  automaticFallback: boolean;
  unifiedBilling: boolean;
  productionGatewayActivated: boolean;
  providerAllowlist: readonly string[];
  modelAllowlist: readonly string[];
  headers: Record<string, string>;
}

export function verifyCloudflareAiGatewayConfig(
  config: CloudflareAiGatewayConfig,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!config.gatewayAuthentication) errors.push("gateway-authentication-required");
  if (config.privateConversationCache) errors.push("private-cache-must-be-off");
  if (config.publicResponseCache) errors.push("public-cache-off-in-pilot");
  if (config.promptResponseLogging) errors.push("payload-logging-must-be-off");
  if (config.metadataLogging !== "minimal") errors.push("metadata-logging-minimal-only");
  if (config.automaticRetry) errors.push("automatic-retry-off-in-pilot");
  if (config.automaticFallback) errors.push("automatic-fallback-off-in-pilot");
  if (config.unifiedBilling) errors.push("unified-billing-not-approved");
  if (config.productionGatewayActivated) errors.push("production-gateway-not-approved-layer-2a");
  if (!config.providerAllowlist.length) errors.push("provider-allowlist-required");
  if (!config.modelAllowlist.length) errors.push("model-allowlist-required");
  for (const [k, v] of Object.entries(CF_AI_GATEWAY_HEADERS)) {
    if (config.headers[k] !== v) errors.push(`header-mismatch:${k}`);
  }
  return { ok: errors.length === 0, errors };
}

export const LAYER2A_CF_AI_GATEWAY_CONFIG: CloudflareAiGatewayConfig = {
  ...CF_AI_GATEWAY_PILOT_CONFIG,
  providerAllowlist: ["mock"],
  modelAllowlist: ["mock"],
  headers: { ...CF_AI_GATEWAY_HEADERS },
};

// ---------- Muse Spark Provider Adapter, one model, no fallback ----------
// The exact API model identifier must come from verified account access
// at Layer 2B approval; it is required configuration, never invented.
// Disabled by default: no key, no approval, or budget 0 means no call.

export interface MuseSparkAdapterConfig {
  enabled: boolean;
  providerApproved: boolean;
  budgetApproved: boolean;
  apiKey?: string;
  modelId?: string;
  endpoint?: string;
  gatewayUrl?: string;
  maxInputTokens: number;
  maxOutputTokens: number;
}

export function verifyMuseSparkAdapterConfig(
  config: MuseSparkAdapterConfig,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (config.maxInputTokens > 8000) errors.push("input-limit-exceeds-pilot");
  if (config.maxOutputTokens > 2000) errors.push("output-limit-exceeds-pilot");
  if (config.enabled) {
    if (!config.providerApproved) errors.push("provider-not-approved");
    if (!config.budgetApproved) errors.push("budget-not-approved");
    if (!config.apiKey) errors.push("api-key-not-configured");
    if (!config.modelId) errors.push("verified-model-id-required");
    if (!config.endpoint && !config.gatewayUrl) errors.push("endpoint-required");
    const url = config.gatewayUrl ?? config.endpoint ?? "";
    if (url && !url.startsWith("https://")) errors.push("https-endpoint-required");
  }
  return { ok: errors.length === 0, errors };
}

export function createMuseSparkAdapter(
  config: MuseSparkAdapterConfig,
  fetchImpl: typeof fetch = fetch,
): ProviderAdapter {
  return {
    name: "meta-model-api",
    model: "muse-spark-1.3",
    async *stream(message: string, signal?: AbortSignal) {
      const check = verifyMuseSparkAdapterConfig(config);
      if (!config.enabled || !check.ok) {
        throw new Error(`muse-spark-adapter-locked:${check.errors.join(",") || "disabled"}`);
      }
      const response = await fetchImpl(config.gatewayUrl ?? config.endpoint!, {
        method: "POST",
        signal,
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${config.apiKey}`,
          ...CF_AI_GATEWAY_HEADERS,
        },
        body: JSON.stringify({
          model: config.modelId,
          stream: true,
          max_tokens: config.maxOutputTokens,
          messages: [{ role: "user", content: message }],
        }),
      });
      if (!response.ok || !response.body) {
        throw new Error(`muse-spark-upstream-${response.status}`);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const parsed = JSON.parse(data) as Record<string, any>;
              const text =
                parsed.choices?.[0]?.delta?.content ??
                parsed.delta?.text ??
                parsed.output_text ??
                "";
              if (typeof text === "string" && text) yield text;
            } catch {
              // Ignore non-JSON keepalive lines; never emit raw upstream data.
            }
          }
        }
      } finally {
        try { await reader.cancel(); } catch { /* upstream already closed */ }
      }
    },
  };
}
