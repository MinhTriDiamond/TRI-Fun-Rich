// TRI Brain Layer 2A - Real AI Foundation (28/12/2026)
// Tri approved Layer 2A at model budget 0 USD, Mock Provider.
// This module is deployable foundation code and verification logic.
// It does NOT provision Cloudflare Access, Durable Objects, AI Gateway,
// secrets, paid resources, or a real model call. Layer 2B remains locked
// until audit plus Tri approval of provider, model, key, budget, scope.

import {
  CF_AI_GATEWAY_HEADERS,
  CF_AI_GATEWAY_PILOT_CONFIG,
  SYSTEM_INSTRUCTIONS_SHA256,
  SYSTEM_INSTRUCTIONS_VERSION,
  canonicalInstructions,
  estimateCostUsd,
  estimateUsageCostUsd,
  maxReservedCostUsd,
  hmacSha256Hex,
  sha256Hex,
  type ProviderAdapter,
} from "./gateway";
import {
  PILOT_MAX_INPUT_TOKENS,
  PILOT_MAX_OUTPUT_TOKENS,
  estimateProviderInputTokens,
  validTokenLimit,
  validUsage,
  type IntegratedProviderAdapter,
  type ProviderEvent,
  type ProviderRequest,
  type ProviderUsage,
} from "./provider";
import {
  DEFAULT_BRAIN_CONTROL,
  LAYER2B_PACKAGE,
  PROVIDER_PACKAGE,
  applyCapabilities,
  migrateAngelPreviewControl,
  buildLayer2BControl,
  isLayer2BControl,
  buildProviderPackageControl,
  isProviderPackageRoutingControl,
  canonicalBrainControlConfig,
  validateControlConfig,
  type BrainControlConfig,
  type CapabilityFacts,
} from "./admin-control";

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

export interface JwksCache {
  keys: AccessJwk[];
  fetchedAtMs: number;
}

// JWKS is loaded only from the configured team domain over HTTPS,
// cached briefly, and refetched once on an unknown kid (key rotation).
// Any network or shape failure fails closed (null principal).
export async function fetchAccessJwks(
  config: CloudflareAccessConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<AccessJwk[] | null> {
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/i.test(config.teamDomain)) return null;
  try {
    const response = await fetchImpl(
      `https://${config.teamDomain}/cdn-cgi/access/certs`,
      { redirect: "manual" },
    );
    if (!response.ok) return null;
    const body = await response.json() as { keys?: unknown };
    if (!Array.isArray(body.keys)) return null;
    const keys = body.keys.filter((k): k is AccessJwk =>
      !!k && typeof k === "object" &&
      (k as AccessJwk).kty === "RSA" &&
      typeof (k as AccessJwk).n === "string" &&
      typeof (k as AccessJwk).e === "string");
    return keys.length ? keys : null;
  } catch {
    return null;
  }
}

export async function verifyAccessWithJwks(
  headers: Headers,
  config: CloudflareAccessConfig | undefined,
  cache: { current: JwksCache | null },
  fetchImpl: typeof fetch = fetch,
  nowMs = Date.now(),
): Promise<AccessPrincipal | null> {
  if (!config) return null;
  const fresh = cache.current && nowMs - cache.current.fetchedAtMs < 5 * 60_000;
  if (!fresh) {
    const keys = await fetchAccessJwks(config, fetchImpl);
    if (!keys) return null;
    cache.current = { keys, fetchedAtMs: nowMs };
  }
  const principal = await verifyCloudflareAccessJwt(
    headers, config, cache.current!.keys, nowMs,
  );
  if (principal) return principal;
  // Possible key rotation: one refetch, then fail closed.
  const keys = await fetchAccessJwks(config, fetchImpl);
  if (!keys) return null;
  cache.current = { keys, fetchedAtMs: nowMs };
  return verifyCloudflareAccessJwt(headers, config, keys, nowMs);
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
  state: "held" | "upstream-authorized" | "settled" | "uncertain" | "released";
  upstreamAuthorizedAtUtc?: string;
  reconciliationLockReason?: "reservation-overrun" | "unpriced-billable";
  dayKey: string;
  monthKey: string;
  overCap: boolean;
  provider?: string;
  model?: string;
  binding?: ProviderStartBinding;
}
export interface ProviderStartBinding {
  controlVersion?: number;
  budgetVersion?: number;
  budgetApprovalId?: string;
  approvalId?: string;
  approvalExpiresAtUtc?: string;
  environment?: string;
}
export interface ProviderStartAuthorizationInput extends ProviderStartBinding {
  requestId: string;
  userId: string;
  provider: string;
  model: string;
  estimateUsd: number;
  facts?: CapabilityFacts;
  deterministicIdentity?: boolean;
  requireAdminControl?: boolean;
}
export interface ProviderBudgetState {
  dailyCapUsd: number;
  monthlyCapUsd: number;
  capBreached: boolean;
  reconciliationLocked?: boolean;
  reconciliationLockReason?: string;
  periods: Record<string, { heldUsd: number; spentUsd: number }>;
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
export type ApprovalScope =
  | "admin-control" | "admin-rollback" | "budget"
  | "system-instructions" | "emergency-resume";
export interface ApprovalRecord {
  id: string;
  scope: ApprovalScope;
  approvedBySubject: string;
  approvedByEmail: string;
  environment: string;
  configVersion?: number;
  configSha256?: string;
  budgetVersion?: number;
  budgetApprovalId?: string;
  dailyCapUsd?: number;
  monthlyCapUsd?: number;
  provider?: string;
  model?: string;
  instructionsVersion?: string;
  instructionsSha256?: string;
  createdAtUtc: string;
  expiresAtUtc: string;
  consumedAtUtc?: string;
}
export type EmergencyState = "RUNNING" | "STOPPED" | "RESUMING";
export interface EmergencyStatus {
  stopped: boolean;
  reason: string;
  state: EmergencyState;
  resumeGeneration: number;
  resumeTransactionId: string | null;
}
export interface AngelQuotaReservation {
  id: string; userId: string; dayKey: string; monthKey: string;
  state: "reserved" | "upstream-started" | "consumed" | "uncertain" | "released-before-upstream";
  dailyCap: number; monthlyCap: number;
  provider?: string; environment?: string; scope?: string;
}
interface DurableState {
  angelQuota?: {
    periods: Record<string, number>;
    reservations: Record<string, AngelQuotaReservation>;
  };
  dailyCapUsd: number;
  monthlyCapUsd: number;
  budgetVersion: number;
  budgetApprovalId: string;
  activeRequestId: string | null;
  capBreached: boolean;
  periods: Record<string, { heldUsd: number; spentUsd: number }>;
  reservations: Record<string, DurableReservation>;
  audit: DurableAuditEntry[];
  idempotency: Record<string, DurableIdempotency>;
  emergency: EmergencyStatus;
  control: BrainControlConfig;
  controlHistory: BrainControlConfig[];
  angelPreviewMigrationApplied?: boolean;
  approvals: Record<string, ApprovalRecord>;
  systemInstructionsApproval: SystemInstructionsApproval | null;
  systemInstructionsApprovals?: Record<string, SystemInstructionsApproval>;
  providerBudgets?: Record<string, ProviderBudgetState>;
}

export function brainControlConfigSha256(
  config: BrainControlConfig,
  facts?: CapabilityFacts,
): string {
  const candidate = facts ? applyCapabilities(config, facts) : config;
  return sha256Hex(canonicalBrainControlConfig(candidate));
}

const STATE_KEY = "tri-brain-layer2a-state-v1";
const validAmount = (n: number) => Number.isFinite(n) && n >= 0;
const periodKeys = (nowMs: number) => {
  const iso = new Date(nowMs).toISOString();
  return { dayKey: iso.slice(0, 10), monthKey: iso.slice(0, 7) };
};
const AUDIT_ACTIONS = new Set(["chat", "emergency-stop", "budget-update", "admin-control", "unknown"]);
const AUDIT_MODELS = new Set(["mock", "simulation", "fake", "muse-ember-1.1", "muse-spark-1.3", "muse-wonder-1.0", "gemini-3.5-flash-lite", "gpt-6-luna", "gemini-specialist", "openai-specialist", "angel-ai", "unknown"]);
const AUDIT_DECISIONS = new Set(["allow", "deny", "cancelled", "error"]);
const AUDIT_REASONS = new Set([
  "integrated-chat-completed", "integrated-chat-cancelled",
  "integrated-chat-failed", "integrated-chat-denied", "integrated-chat-started",
  "emergency-stop", "emergency-stop-before-upstream", "operator-stop", "budget-update-approved", "admin-control-updated", "admin-control-rollback",
  "provider-start-authorized", "provider-start-replay-denied", "reservation-overrun", "unpriced-billable", "provider-reconciliation-lock", "provider-reconciliation-unlock",
  "redacted-unsafe-metadata",
]);
const safeFrom = (allowed: Set<string>) => (v: string) =>
  allowed.has(v) ? v : "redacted-unsafe-metadata";
const safeCode = safeFrom(AUDIT_REASONS);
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
    if (existing) {
      existing.control ??= structuredClone(DEFAULT_BRAIN_CONTROL);
      existing.controlHistory ??= [];
      existing.angelPreviewMigrationApplied ??= false;
      existing.budgetVersion ??= 1;
      existing.budgetApprovalId ??= "layer-2a-budget-zero";
      existing.activeRequestId ??= null;
      existing.approvals ??= {};
      existing.systemInstructionsApproval ??= null;
      existing.systemInstructionsApprovals ??= {};
      existing.providerBudgets ??= {};
      existing.angelQuota ??= { periods: {}, reservations: {} };
      existing.emergency ??= { stopped: false, reason: "", state: "RUNNING", resumeGeneration: 0, resumeTransactionId: null };
      existing.emergency.state ??= existing.emergency.stopped ? "STOPPED" : "RUNNING";
      // RESUMING is an execution lock, never an open state. Normalize
      // legacy/inconsistent records fail closed.
      existing.emergency.stopped = existing.emergency.state !== "RUNNING";
      if (!Number.isInteger(existing.emergency.resumeGeneration) || existing.emergency.resumeGeneration < 0) existing.emergency.resumeGeneration = 0;
      if (typeof existing.emergency.resumeTransactionId !== "string" || !existing.emergency.resumeTransactionId) existing.emergency.resumeTransactionId = null;
      if (existing.emergency.state !== "RESUMING") existing.emergency.resumeTransactionId = null;
      return existing;
    }
    return {
      dailyCapUsd: this.caps.dailyCapUsd,
      monthlyCapUsd: this.caps.monthlyCapUsd,
      budgetVersion: 1,
      budgetApprovalId: "layer-2a-budget-zero",
      activeRequestId: null,
      capBreached: false,
      periods: {},
      reservations: {},
      audit: [],
      idempotency: {},
      emergency: { stopped: false, reason: "", state: "RUNNING", resumeGeneration: 0, resumeTransactionId: null },
      control: structuredClone(DEFAULT_BRAIN_CONTROL),
      controlHistory: [],
      angelPreviewMigrationApplied: false,
      approvals: {},
      systemInstructionsApproval: null,
      systemInstructionsApprovals: {},
      providerBudgets: {},
      angelQuota: { periods: {}, reservations: {} },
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

  createApproval(input: Omit<ApprovalRecord, "createdAtUtc" | "consumedAtUtc">, nowMs = Date.now()) {
    return this.run((state) => {
      const expiry = Date.parse(input.expiresAtUtc);
      if (!/^[a-z0-9][a-z0-9:._-]{2,95}$/.test(input.id) || state.approvals[input.id]) return null;
      if (!input.approvedBySubject || !input.approvedByEmail || !input.environment) return null;
      if (!Number.isFinite(expiry) || expiry <= nowMs || expiry > nowMs + 31 * 24 * 3600_000) return null;
      if ((input.scope === "admin-control" || input.scope === "admin-rollback") &&
          (!Number.isInteger(input.configVersion) ||
           !/^[a-f0-9]{64}$/.test(input.configSha256 ?? ""))) return null;
      if (input.scope === "budget" && (!Number.isInteger(input.budgetVersion) ||
          !validAmount(input.dailyCapUsd ?? NaN) || !validAmount(input.monthlyCapUsd ?? NaN))) return null;
      if (input.scope === "system-instructions" &&
          (!input.provider || !input.model || !input.instructionsVersion ||
           !/^[a-f0-9]{64}$/.test(input.instructionsSha256 ?? "") ||
           !Number.isInteger(input.budgetVersion) || !input.budgetApprovalId ||
           !validAmount(input.dailyCapUsd ?? NaN) || !validAmount(input.monthlyCapUsd ?? NaN))) return null;
      const record: ApprovalRecord = {
        ...structuredClone(input), createdAtUtc: new Date(nowMs).toISOString(),
      };
      state.approvals[record.id] = record;
      return structuredClone(record);
    });
  }
  private consumeApproval(state: DurableState, input: {
    approvalId: string; scope: ApprovalScope; subject: string; email: string;
    environment: string; configVersion?: number; configSha256?: string;
    budgetVersion?: number; budgetApprovalId?: string;
    dailyCapUsd?: number; monthlyCapUsd?: number;
  }, nowMs = Date.now()): ApprovalRecord | null {
    const record = state.approvals[input.approvalId];
    if (!record || record.consumedAtUtc || record.scope !== input.scope) return null;
    if (record.approvedBySubject !== input.subject || record.approvedByEmail !== input.email) return null;
    if (record.environment !== input.environment) return null;
    if (Date.parse(record.expiresAtUtc) <= nowMs) return null;
    if (input.configVersion !== undefined && record.configVersion !== input.configVersion) return null;
    if (input.configSha256 !== undefined && record.configSha256 !== input.configSha256) return null;
    if ((record.scope === "admin-control" || record.scope === "admin-rollback") &&
        input.configSha256 === undefined) return null;
    if (input.budgetVersion !== undefined && record.budgetVersion !== input.budgetVersion) return null;
    if (input.budgetApprovalId !== undefined &&
        record.budgetApprovalId !== input.budgetApprovalId) return null;
    if (input.dailyCapUsd !== undefined && record.dailyCapUsd !== input.dailyCapUsd) return null;
    if (input.monthlyCapUsd !== undefined && record.monthlyCapUsd !== input.monthlyCapUsd) return null;
    record.consumedAtUtc = new Date(nowMs).toISOString();
    return record;
  }
  consumeEmergencyResumeApproval(input: {
    approvalId: string; subject: string; email: string; environment: string;
  }) {
    return this.run((state) => Boolean(this.consumeApproval(state, {
      ...input, scope: "emergency-resume",
    })));
  }

  reserve(id: string, userId: string, estimateUsd: number, nowMs = Date.now(),
    provider?: string, model?: string, binding?: ProviderStartBinding) {
    return this.run((state) => {
      if (state.capBreached || state.emergency.stopped || state.emergency.state !== "RUNNING") return null;
      if (!id || !validAmount(estimateUsd) || state.reservations[id]) return null;
      const paidRoute = PROVIDER_PACKAGE.routes.find((route) =>
        route.provider === provider && route.model === model);
      const providerBudget = provider ? state.providerBudgets?.[provider] : undefined;
      // A paid specialist can reserve only inside the activated
      // provider package, with its own 0.50/day and 10/month ledger.
      // ANGEL AI and deterministic identity reserve 0 USD and do not
      // need a paid-provider budget.
      const legacyPricedRoute = (!provider && !model) ||
        (provider === "meta-model-api" && model === "muse-spark-1.3");
      if (estimateUsd > 0 && !legacyPricedRoute && (!paidRoute || !providerBudget ||
          providerBudget.capBreached ||
          providerBudget.dailyCapUsd !== PROVIDER_PACKAGE.dailyCapUsd ||
          providerBudget.monthlyCapUsd !== PROVIDER_PACKAGE.monthlyCapUsd)) return null;
      if (provider && state.providerBudgets?.[provider]?.reconciliationLocked) return null;
      const { dayKey, monthKey } = periodKeys(nowMs);
      const day = this.period(state, `d:${dayKey}`);
      const month = this.period(state, `m:${monthKey}`);
      if (day.spentUsd + day.heldUsd + estimateUsd > state.dailyCapUsd) return null;
      if (month.spentUsd + month.heldUsd + estimateUsd > state.monthlyCapUsd) return null;
      let providerDay: { heldUsd: number; spentUsd: number } | undefined;
      let providerMonth: { heldUsd: number; spentUsd: number } | undefined;
      if (paidRoute && providerBudget) {
        providerDay = providerBudget.periods[`d:${dayKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        providerMonth = providerBudget.periods[`m:${monthKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        if (providerDay.spentUsd + providerDay.heldUsd + estimateUsd >
            providerBudget.dailyCapUsd) return null;
        if (providerMonth.spentUsd + providerMonth.heldUsd + estimateUsd >
            providerBudget.monthlyCapUsd) return null;
      }
      const r: DurableReservation = {
        id, userId, estimateUsd, actualUsd: null, state: "held",
        dayKey, monthKey, overCap: false, provider, model,
        binding: binding ? structuredClone(binding) : undefined,
      };
      state.reservations[id] = r;
      day.heldUsd += estimateUsd;
      month.heldUsd += estimateUsd;
      if (providerDay && providerMonth) {
        providerDay.heldUsd += estimateUsd;
        providerMonth.heldUsd += estimateUsd;
      }
      return { ...r };
    });
  }

  private lockProviderForReconciliation(
    state: DurableState,
    r: DurableReservation,
    reason: "reservation-overrun" | "unpriced-billable",
  ) {
    r.state = "uncertain";
    r.reconciliationLockReason = reason;
    if (r.provider && state.providerBudgets?.[r.provider]) {
      state.providerBudgets[r.provider].reconciliationLocked = true;
      state.providerBudgets[r.provider].reconciliationLockReason = reason;
    }
    this.appendAuditState(state, {
      requestId: r.id, userId: r.userId, action: "chat",
      model: r.model ?? "unknown", decision: "error", reason,
    });
    this.appendAuditState(state, {
      requestId: r.id, userId: r.userId, action: "chat",
      model: r.model ?? "unknown", decision: "deny",
      reason: "provider-reconciliation-lock",
    });
  }

  settle(id: string, actualUsd: number) {
    return this.run((state) => {
      const r = state.reservations[id];
      if (!r || (r.state !== "held" && r.state !== "upstream-authorized" && r.state !== "uncertain")) return null;
      if (!validAmount(actualUsd) || actualUsd > r.estimateUsd) {
        this.lockProviderForReconciliation(state, r,
          validAmount(actualUsd) ? "reservation-overrun" : "unpriced-billable");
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
      let providerOverCap = false;
      const providerBudget = r.provider ? state.providerBudgets?.[r.provider] : undefined;
      if (providerBudget) {
        const pDay = providerBudget.periods[`d:${r.dayKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        const pMonth = providerBudget.periods[`m:${r.monthKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        providerOverCap =
          pDay.spentUsd + pDay.heldUsd - r.estimateUsd + actualUsd > providerBudget.dailyCapUsd ||
          pMonth.spentUsd + pMonth.heldUsd - r.estimateUsd + actualUsd > providerBudget.monthlyCapUsd;
        pDay.heldUsd -= r.estimateUsd;
        pMonth.heldUsd -= r.estimateUsd;
        pDay.spentUsd += actualUsd;
        pMonth.spentUsd += actualUsd;
        if (providerOverCap) providerBudget.capBreached = true;
      }
      r.actualUsd = actualUsd;
      r.overCap = overDaily || overMonthly || providerOverCap;
      r.state = "settled";
      // A single-provider breach locks that provider. Only a total
      // ledger breach locks every paid route through capBreached.
      if (overDaily || overMonthly) state.capBreached = true;
      return { ...r };
    });
  }

  release(id: string) {
    return this.run((state) => {
      const r = state.reservations[id];
      if (!r || r.state !== "held") return false;
      this.period(state, `d:${r.dayKey}`).heldUsd -= r.estimateUsd;
      this.period(state, `m:${r.monthKey}`).heldUsd -= r.estimateUsd;
      const providerBudget = r.provider ? state.providerBudgets?.[r.provider] : undefined;
      if (providerBudget) {
        const pDay = providerBudget.periods[`d:${r.dayKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        const pMonth = providerBudget.periods[`m:${r.monthKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        pDay.heldUsd -= r.estimateUsd;
        pMonth.heldUsd -= r.estimateUsd;
      }
      r.state = "released";
      return true;
    });
  }

  private appendAuditState(state: DurableState, input: {
    requestId: string; userId: string; action: string; model: string;
    decision: string; reason: string;
  }) {
    const prevHash = state.audit.length ? state.audit[state.audit.length - 1].hash : "genesis";
    const base = {
      seq: state.audit.length + 1,
      prevHash,
      timeUtc: new Date().toISOString(),
      requestId: safeId(input.requestId),
      userId: safeId(input.userId),
      action: safeFrom(AUDIT_ACTIONS)(input.action),
      model: safeFrom(AUDIT_MODELS)(input.model === "fake" ? "simulation" : input.model),
      decision: safeFrom(AUDIT_DECISIONS)(input.decision.toLowerCase()),
      reason: safeCode(input.reason),
      instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
    };
    const entry = { ...base, hash: sha256Hex(prevHash + "\n" + JSON.stringify(base)) };
    state.audit.push(entry);
    return { ...entry };
  }

  appendAudit(input: {
    requestId: string; userId: string; action: string; model: string;
    decision: string; reason: string;
  }) {
    return this.run((state) => this.appendAuditState(state, input));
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

  // Recovery verification: a signed checkpoint may lag audit entries
  // appended before a checkpoint write failed. It is safe to advance
  // only when it exactly matches a verified prefix of the full chain.
  // Hash-chain prefix verification without the checkpoint HMAC. This
  // is used only for an explicitly approved checkpoint-secret rotation:
  // the stored seq/lastHash must still match the verified audit chain
  // before the checkpoint is re-signed with the new secret.
  private verifyAuditPrefixHashState(
    state: DurableState,
    checkpoint: { seq: number; lastHash: string; instructionsVersion: string },
  ): boolean {
    if (!Number.isInteger(checkpoint.seq) || checkpoint.seq < 0 ||
        checkpoint.seq > state.audit.length ||
        checkpoint.instructionsVersion !== SYSTEM_INSTRUCTIONS_VERSION) return false;
    let prev = "genesis";
    for (let i = 0; i < state.audit.length; i++) {
      const e = state.audit[i];
      if (e.seq !== i + 1 || e.prevHash !== prev) return false;
      const { hash, ...base } = e;
      if (sha256Hex(e.prevHash + "\n" + JSON.stringify(base)) !== hash) return false;
      prev = e.hash;
      if (e.seq === checkpoint.seq && prev !== checkpoint.lastHash) return false;
    }
    if (checkpoint.seq === 0 && checkpoint.lastHash !== "genesis") return false;
    return true;
  }

  verifyAuditPrefixHash(
    checkpoint: { seq: number; lastHash: string; instructionsVersion: string },
  ) {
    return this.run((state) => this.verifyAuditPrefixHashState(state, checkpoint));
  }

  verifyAuditPrefix(
    checkpoint: { seq: number; lastHash: string; instructionsVersion: string; signature: string },
    secret: string,
  ) {
    return this.run((state) => {
      if (!secret || !this.verifyAuditPrefixHashState(state, checkpoint)) return false;
      const expected = hmacSha256Hex(
        secret,
        `${checkpoint.seq}\n${checkpoint.lastHash}\n${checkpoint.instructionsVersion}`,
      );
      return expected === checkpoint.signature;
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
      // Direct open is intentionally impossible: RESUME must pass
      // through RESUMING via begin/complete below. A legacy direct
      // false request therefore remains locked in STOPPED.
      if (stopped) {
        // STOP invalidates any in-flight RESUME transaction. A later
        // completion/abort carrying the old generation/ID is stale.
        state.emergency = {
          stopped: true, reason: safeCode(reason || "operator-stop"), state: "STOPPED",
          resumeGeneration: state.emergency.resumeGeneration + 1,
          resumeTransactionId: null,
        };
      } else if (state.emergency.state === "RUNNING" || state.emergency.state === "RESUMING") {
        state.emergency = { ...state.emergency };
      } else {
        state.emergency = {
          stopped: true, reason: state.emergency.reason || "operator-stop", state: "STOPPED",
          resumeGeneration: state.emergency.resumeGeneration,
          resumeTransactionId: null,
        };
      }
      return { ...state.emergency };
    });
  }

  emergency() {
    return this.run((state) => ({ ...state.emergency }));
  }

  // Atomically consume the one-time resume approval and enter
  // RESUMING. stopped stays true throughout RESUMING, so reserve,
  // execution claim and every provider recheck remain locked until
  // audit + checkpoint complete and completeEmergencyResume runs.
  beginEmergencyResume(input: {
    approvalId: string; subject: string; email: string; environment: string;
    reason?: string;
  }) {
    return this.run((state) => {
      if (state.emergency.state !== "STOPPED" || !state.emergency.stopped) return null;
      if (!this.consumeApproval(state, {
        approvalId: input.approvalId, scope: "emergency-resume",
        subject: input.subject, email: input.email,
        environment: input.environment,
      })) return null;
      const resumeGeneration = state.emergency.resumeGeneration + 1;
      state.emergency = {
        stopped: true,
        reason: safeCode(input.reason || "operator-stop"),
        state: "RESUMING",
        resumeGeneration,
        resumeTransactionId: `resume-${resumeGeneration}-${input.approvalId}`,
      };
      return { ...state.emergency };
    });
  }

  completeEmergencyResume(resumeTransactionId: string, resumeGeneration: number) {
    return this.run((state) => {
      if (state.emergency.state !== "RESUMING" || !state.emergency.stopped) return null;
      if (state.emergency.resumeTransactionId !== resumeTransactionId ||
          state.emergency.resumeGeneration !== resumeGeneration) return null;
      state.emergency = {
        stopped: false, reason: "", state: "RUNNING",
        resumeGeneration, resumeTransactionId: null,
      };
      return { ...state.emergency };
    });
  }

  abortEmergencyResume(
    resumeTransactionId: string,
    resumeGeneration: number,
    reason = "operator-stop",
  ) {
    return this.run((state) => {
      if (state.emergency.state === "RESUMING" &&
          state.emergency.resumeTransactionId === resumeTransactionId &&
          state.emergency.resumeGeneration === resumeGeneration) {
        state.emergency = {
          stopped: true, reason: safeCode(reason), state: "STOPPED",
          resumeGeneration: resumeGeneration + 1,
          resumeTransactionId: null,
        };
      }
      return { ...state.emergency };
    });
  }

  markUncertain(
    id: string,
    reason?: "reservation-overrun" | "unpriced-billable" | "uncertain-dispatch",
  ) {
    return this.run((state) => {
      const r = state.reservations[id];
      if (!r || (r.state !== "held" && r.state !== "upstream-authorized" &&
          r.state !== "uncertain")) return false;
      if (r.state === "uncertain" && r.reconciliationLockReason &&
          reason !== "reservation-overrun" && reason !== "unpriced-billable") {
        return true;
      }
      if (reason === "reservation-overrun" || reason === "unpriced-billable") {
        this.lockProviderForReconciliation(state, r, reason);
      } else {
        r.state = "uncertain";
      }
      return true;
    });
  }

  reconcile(id: string, actualUsd: number) {
    return this.run((state) => {
      const r = state.reservations[id];
      if (!r || (r.state !== "uncertain" && r.state !== "held" && r.state !== "upstream-authorized")) return null;
      if (!validAmount(actualUsd)) return null;
      const day = this.period(state, `d:${r.dayKey}`);
      const month = this.period(state, `m:${r.monthKey}`);
      const over = day.spentUsd + day.heldUsd - r.estimateUsd + actualUsd > state.dailyCapUsd ||
        month.spentUsd + month.heldUsd - r.estimateUsd + actualUsd > state.monthlyCapUsd;
      day.heldUsd -= r.estimateUsd;
      month.heldUsd -= r.estimateUsd;
      day.spentUsd += actualUsd;
      month.spentUsd += actualUsd;
      let providerOverCap = false;
      const providerBudget = r.provider ? state.providerBudgets?.[r.provider] : undefined;
      if (providerBudget) {
        const pDay = providerBudget.periods[`d:${r.dayKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        const pMonth = providerBudget.periods[`m:${r.monthKey}`] ??= { heldUsd: 0, spentUsd: 0 };
        providerOverCap =
          pDay.spentUsd + pDay.heldUsd - r.estimateUsd + actualUsd > providerBudget.dailyCapUsd ||
          pMonth.spentUsd + pMonth.heldUsd - r.estimateUsd + actualUsd > providerBudget.monthlyCapUsd;
        pDay.heldUsd -= r.estimateUsd;
        pMonth.heldUsd -= r.estimateUsd;
        pDay.spentUsd += actualUsd;
        pMonth.spentUsd += actualUsd;
        if (providerOverCap) providerBudget.capBreached = true;
      }
      r.actualUsd = actualUsd;
      r.overCap = over || providerOverCap;
      r.state = "settled";
      if (over) state.capBreached = true;
      if (r.provider && providerBudget?.reconciliationLocked &&
          !Object.values(state.reservations).some((item) =>
            item.provider === r.provider && item.state === "uncertain" &&
            item.reconciliationLockReason)) {
        providerBudget.reconciliationLocked = false;
        delete providerBudget.reconciliationLockReason;
        this.appendAuditState(state, {
          requestId: r.id, userId: r.userId, action: "chat",
          model: r.model ?? "unknown", decision: "allow",
          reason: "provider-reconciliation-unlock",
        });
      }
      return { ...r };
    });
  }

  // Global concurrency authority: one executing request system-wide,
  // consistent across isolates and restart because it lives in state.
  claimExecution(requestId: string) {
    return this.run((state) => {
      if (state.emergency.stopped || state.emergency.state !== "RUNNING") return false;
      if (state.activeRequestId && state.activeRequestId !== requestId) return false;
      state.activeRequestId = requestId;
      return true;
    });
  }

  releaseExecution(requestId: string) {
    return this.run((state) => {
      if (state.activeRequestId !== requestId) return false;
      state.activeRequestId = null;
      return true;
    });
  }

  // Final atomic provider-start authorization. This is the last
  // Durable State decision before upstream: Emergency Stop, Admin
  // provider/model state, capability facts, approval identity and
  // expiry, budget version, reservation binding and the single
  // execution slot are checked in one serialized state transition.
  authorizeProviderStart(
    input: ProviderStartAuthorizationInput,
    nowMs = Date.now(),
  ) {
    return this.run((state) => {
      const deny = (reason: string) => ({ authorized: false, reason });
      if (state.emergency.stopped || state.emergency.state !== "RUNNING") {
        this.appendAuditState(state, {
          requestId: input.requestId, userId: input.userId, action: "chat",
          model: input.model, decision: "deny",
          reason: "emergency-stop-before-upstream",
        });
        return deny("emergency-stop");
      }
      if (state.activeRequestId && state.activeRequestId !== input.requestId) {
        return deny("execution-slot-held");
      }
      const reservation = state.reservations[input.requestId];
      if (reservation && reservation.state !== "held") {
        this.appendAuditState(state, {
          requestId: input.requestId, userId: input.userId, action: "chat",
          model: input.model, decision: "deny",
          reason: "provider-start-replay-denied",
        });
        return deny("provider-start-already-authorized");
      }
      if (!reservation ||
          reservation.userId !== input.userId ||
          reservation.provider !== input.provider ||
          reservation.model !== input.model ||
          reservation.estimateUsd !== input.estimateUsd) {
        return deny("reservation-binding-mismatch");
      }
      const binding = reservation.binding;
      if (binding) {
        if (binding.controlVersion !== input.controlVersion ||
            binding.budgetVersion !== input.budgetVersion ||
            binding.budgetApprovalId !== input.budgetApprovalId ||
            binding.approvalId !== input.approvalId ||
            binding.approvalExpiresAtUtc !== input.approvalExpiresAtUtc ||
            binding.environment !== input.environment) {
          return deny("reservation-approval-binding-mismatch");
        }
      }
      if (input.controlVersion !== undefined &&
          input.controlVersion !== state.control.version) {
        return deny("control-version-changed");
      }
      if (input.budgetVersion !== undefined &&
          input.budgetVersion !== state.budgetVersion) {
        return deny("budget-version-changed");
      }
      if (input.budgetApprovalId !== undefined &&
          input.budgetApprovalId !== state.budgetApprovalId) {
        return deny("budget-approval-changed");
      }
      if (!input.deterministicIdentity && input.requireAdminControl !== false) {
        const control = input.facts
          ? applyCapabilities(state.control, input.facts)
          : state.control;
        const provider = control.providers.find((item) =>
          item.provider === input.provider);
        const model = control.models.find((item) =>
          item.provider === input.provider && item.model === input.model);
        if (!provider?.enabled || !provider.configured || !provider.approved ||
            !model?.enabled || !model.configured || !model.approved ||
            model.role === "off" || model.role === "fallback" ||
            control.fallbackEnabled) {
          return deny("provider-or-model-not-enabled");
        }
      }
      const paidRoute = PROVIDER_PACKAGE.routes.some((route) =>
        route.provider === input.provider && route.model === input.model);
      const approval = paidRoute
        ? state.systemInstructionsApprovals?.[`${input.provider}/${input.model}`]
        : input.provider === "meta-model-api" && input.model === "muse-spark-1.3"
          ? state.systemInstructionsApproval ?? undefined
          : undefined;
      if (paidRoute || approval) {
        if (!approval || approval.approvalId !== input.approvalId ||
            approval.expiresAtUtc !== input.approvalExpiresAtUtc ||
            approval.environment !== input.environment ||
            approval.provider !== input.provider ||
            approval.model !== input.model ||
            approval.budgetVersion !== state.budgetVersion ||
            approval.budgetApprovalId !== state.budgetApprovalId ||
            Date.parse(approval.expiresAtUtc) <= nowMs) {
          return deny("approval-expired-or-changed");
        }
        const providerBudget = state.providerBudgets?.[input.provider];
        if (paidRoute && (!providerBudget || providerBudget.capBreached ||
            providerBudget.dailyCapUsd !== PROVIDER_PACKAGE.dailyCapUsd ||
            providerBudget.monthlyCapUsd !== PROVIDER_PACKAGE.monthlyCapUsd ||
            state.dailyCapUsd !== PROVIDER_PACKAGE.totalDailyCapUsd ||
            state.monthlyCapUsd !== PROVIDER_PACKAGE.totalMonthlyCapUsd ||
            state.capBreached)) {
          return deny("provider-budget-not-approved");
        }
      }
      if (state.providerBudgets?.[input.provider]?.reconciliationLocked) {
        return deny("provider-reconciliation-locked");
      }
      let angelQuota: AngelQuotaReservation | undefined;
      if (input.provider === "angel-ai" && !input.deterministicIdentity) {
        angelQuota = state.angelQuota?.reservations[input.requestId];
        if (!angelQuota || angelQuota.state !== "reserved" ||
            angelQuota.userId !== input.userId ||
            angelQuota.provider !== "angel-ai") {
          return deny("angel-quota-binding-mismatch");
        }
      }
      // START-ONCE: consume the held reservation and, for ANGEL AI,
      // transition quota in this same serialized Durable mutation.
      reservation.state = "upstream-authorized";
      reservation.upstreamAuthorizedAtUtc = new Date(nowMs).toISOString();
      if (angelQuota) angelQuota.state = "upstream-started";
      state.activeRequestId = input.requestId;
      this.appendAuditState(state, {
        requestId: input.requestId, userId: input.userId, action: "chat",
        model: input.model, decision: "allow",
        reason: "provider-start-authorized",
      });
      return { authorized: true, reason: "authorized" };
    });
  }

  // Budget changes require a versioned approval record, never a bare
  // environment-variable edit. Version must increase by exactly one.
  updateBudget(input: {
    dailyCapUsd: number;
    monthlyCapUsd: number;
    version: number;
    approvalId: string;
    approvedBySubject: string;
    approvedByEmail: string;
    environment: string;
  }) {
    return this.run((state) => {
      if (!validAmount(input.dailyCapUsd) || !validAmount(input.monthlyCapUsd)) return null;
      if (input.version !== state.budgetVersion + 1) return null;
      if (!this.consumeApproval(state, {
        approvalId: input.approvalId, scope: "budget",
        subject: input.approvedBySubject, email: input.approvedByEmail,
        environment: input.environment, budgetVersion: input.version,
        dailyCapUsd: input.dailyCapUsd, monthlyCapUsd: input.monthlyCapUsd,
      })) return null;
      state.dailyCapUsd = input.dailyCapUsd;
      state.monthlyCapUsd = input.monthlyCapUsd;
      state.budgetVersion = input.version;
      state.budgetApprovalId = input.approvalId;
      return {
        dailyCapUsd: state.dailyCapUsd,
        monthlyCapUsd: state.monthlyCapUsd,
        budgetVersion: state.budgetVersion,
        budgetApprovalId: state.budgetApprovalId,
      };
    });
  }

  getControl(facts: CapabilityFacts) {
    return this.run((state) => {
      if (!state.angelPreviewMigrationApplied) {
        const migrated = migrateAngelPreviewControl(state.control, facts);
        if (migrated) {
          state.controlHistory.push(structuredClone(state.control));
          if (state.controlHistory.length > 20) state.controlHistory.shift();
          state.control = migrated;
          state.angelPreviewMigrationApplied = true;
          this.appendAuditState(state, {
            requestId: "tri-angel-preview-migration",
            userId: "tri-approved-preview-route",
            action: "admin-control", model: "angel-ai",
            decision: "allow", reason: "admin-control-updated",
          });
        }
      }
      return applyCapabilities(state.control, facts);
    });
  }

  updateControl(input: {
    expectedVersion: number;
    approvalId: string;
    approvedBySubject: string;
    approvedByEmail: string;
    environment: string;
    config: BrainControlConfig;
    facts: CapabilityFacts;
  }) {
    return this.run((state) => {
      if (input.expectedVersion !== state.control.version) return null;
      const candidate = applyCapabilities({
        ...structuredClone(input.config),
        version: state.control.version + 1,
        approvalId: input.approvalId,
        updatedBy: input.approvedByEmail,
        updatedAtUtc: new Date().toISOString(),
      }, input.facts);
      const check = validateControlConfig(candidate);
      if (!check.ok) return null;
      if (!this.consumeApproval(state, {
        approvalId: input.approvalId, scope: "admin-control",
        subject: input.approvedBySubject, email: input.approvedByEmail,
        environment: input.environment, configVersion: candidate.version,
        configSha256: brainControlConfigSha256(candidate),
      })) return null;
      state.controlHistory.push(structuredClone(state.control));
      if (state.controlHistory.length > 20) state.controlHistory.shift();
      state.control = candidate;
      return structuredClone(candidate);
    });
  }

  rollbackControl(input: {
    expectedVersion: number;
    approvalId: string;
    approvedBySubject: string;
    approvedByEmail: string;
    environment: string;
    facts: CapabilityFacts;
  }) {
    return this.run((state) => {
      if (input.expectedVersion !== state.control.version) return null;
      const previous = state.controlHistory[state.controlHistory.length - 1];
      if (!previous) return null;
      const candidate = applyCapabilities({
        ...structuredClone(previous),
        version: state.control.version + 1,
        approvalId: input.approvalId,
        updatedBy: input.approvedByEmail,
        updatedAtUtc: new Date().toISOString(),
      }, input.facts);
      const check = validateControlConfig(candidate);
      if (!check.ok) return null;
      if (!this.consumeApproval(state, {
        approvalId: input.approvalId, scope: "admin-rollback",
        subject: input.approvedBySubject, email: input.approvedByEmail,
        environment: input.environment, configVersion: candidate.version,
        configSha256: brainControlConfigSha256(candidate),
      })) return null;
      state.controlHistory.pop();
      state.controlHistory.push(structuredClone(state.control));
      state.control = candidate;
      return structuredClone(candidate);
    });
  }


  layer2bStatus() {
    return this.run((state) => ({
      budget: {
        dailyCapUsd: state.dailyCapUsd,
        monthlyCapUsd: state.monthlyCapUsd,
        budgetVersion: state.budgetVersion,
        budgetApprovalId: state.budgetApprovalId,
        capBreached: state.capBreached,
      },
      control: structuredClone(state.control),
      emergency: { ...state.emergency },
      activeRequestId: state.activeRequestId,
      systemInstructionsApproval: state.systemInstructionsApproval
        ? structuredClone(state.systemInstructionsApproval) : null,
    }));
  }


  providerPackageStatus(nowMs = Date.now()) {
    return this.run((state) => {
      const { dayKey, monthKey } = periodKeys(nowMs);
      const providerBudgets: Record<string, ProviderBudgetState & {
        dailyHeldUsd: number; dailySpentUsd: number;
        monthlyHeldUsd: number; monthlySpentUsd: number;
      }> = {};
      for (const route of PROVIDER_PACKAGE.routes) {
        const budget = state.providerBudgets?.[route.provider] ?? {
          dailyCapUsd: 0, monthlyCapUsd: 0, capBreached: false, periods: {},
        };
        providerBudgets[route.provider] = {
          ...structuredClone(budget),
          dailyHeldUsd: budget.periods[`d:${dayKey}`]?.heldUsd ?? 0,
          dailySpentUsd: budget.periods[`d:${dayKey}`]?.spentUsd ?? 0,
          monthlyHeldUsd: budget.periods[`m:${monthKey}`]?.heldUsd ?? 0,
          monthlySpentUsd: budget.periods[`m:${monthKey}`]?.spentUsd ?? 0,
        };
      }
      return {
        budget: {
          dailyCapUsd: state.dailyCapUsd,
          monthlyCapUsd: state.monthlyCapUsd,
          budgetVersion: state.budgetVersion,
          budgetApprovalId: state.budgetApprovalId,
          capBreached: state.capBreached,
        },
        providerBudgets,
        control: structuredClone(state.control),
        emergency: { ...state.emergency },
        activeRequestId: state.activeRequestId,
        systemInstructionsApprovals: structuredClone(state.systemInstructionsApprovals ?? {}),
      };
    });
  }

  // One authenticated operator action activates the exact package Tri
  // approved: ANGEL AI primary plus Gemini, OpenAI and Muse Ember as
  // explicit specialists, each with a separate Durable budget ledger.
  // Server facts must prove the gateway token and declarations are
  // configured; provider keys themselves remain in AI Gateway BYOK.
  activateProviderPackage(input: {
    approvedBySubject: string;
    approvedByEmail: string;
    environment: string;
    approvalNonce: string;
    facts: CapabilityFacts;
  }, nowMs = Date.now()): Promise<ProviderPackageActivationResult> {
    return this.run((state): ProviderPackageActivationResult => {
      const status = () => {
        const { dayKey, monthKey } = periodKeys(nowMs);
        const providerBudgets: ProviderPackageActivationResult["providerBudgets"] = {};
        for (const route of PROVIDER_PACKAGE.routes) {
          const budget = state.providerBudgets?.[route.provider] ?? {
            dailyCapUsd: 0, monthlyCapUsd: 0, capBreached: false, periods: {},
          };
          providerBudgets[route.provider] = {
            ...structuredClone(budget),
            dailyHeldUsd: budget.periods[`d:${dayKey}`]?.heldUsd ?? 0,
            dailySpentUsd: budget.periods[`d:${dayKey}`]?.spentUsd ?? 0,
            monthlyHeldUsd: budget.periods[`m:${monthKey}`]?.heldUsd ?? 0,
            monthlySpentUsd: budget.periods[`m:${monthKey}`]?.spentUsd ?? 0,
          };
        }
        return providerBudgets;
      };
      const fail = (reason: string): ProviderPackageActivationResult => ({
        ok: false, reason, alreadyActivated: false,
        budget: {
          dailyCapUsd: state.dailyCapUsd,
          monthlyCapUsd: state.monthlyCapUsd,
          budgetVersion: state.budgetVersion,
          budgetApprovalId: state.budgetApprovalId,
          capBreached: state.capBreached,
        },
        providerBudgets: status(),
        control: structuredClone(state.control),
        systemInstructionsApprovals: structuredClone(state.systemInstructionsApprovals ?? {}),
      });
      if (input.environment !== "preview" && input.environment !== "production") return fail("provider-package-environment-invalid");
      if (!input.approvedBySubject || !input.approvedByEmail) {
        return fail("provider-package-operator-required");
      }
      if (!/^[a-z0-9][a-z0-9-]{7,47}$/.test(input.approvalNonce)) {
        return fail("provider-package-approval-nonce-invalid");
      }
      const angelFact = input.facts.providers["angel-ai"];
      const angelModelFact = input.facts.models["angel-ai/angel-ai"];
      if (!angelFact?.configured || !angelFact.approved ||
          !angelModelFact?.configured || !angelModelFact.approved) {
        return fail("provider-package-angel-not-ready");
      }
      for (const route of PROVIDER_PACKAGE.routes) {
        const providerFact = input.facts.providers[route.provider];
        const modelFact = input.facts.models[`${route.provider}/${route.model}`];
        if (!providerFact?.configured || !modelFact?.configured) {
          return fail(`provider-package-not-configured:${route.provider}`);
        }
      }
      if (state.emergency.stopped || state.emergency.state !== "RUNNING") {
        return fail("emergency-stop");
      }
      if (state.activeRequestId) return fail("provider-package-request-active");
      if (state.capBreached) return fail("provider-package-cap-breached");
      if (PROVIDER_PACKAGE.routes.some((route) =>
        state.providerBudgets?.[route.provider]?.capBreached)) {
        return fail("provider-package-provider-cap-breached");
      }

      const exactTotalBudget =
        state.dailyCapUsd === PROVIDER_PACKAGE.totalDailyCapUsd &&
        state.monthlyCapUsd === PROVIDER_PACKAGE.totalMonthlyCapUsd;
      const approvalsValid = PROVIDER_PACKAGE.routes.every((route) =>
        verifySystemInstructionsApproval(
          state.systemInstructionsApprovals?.[`${route.provider}/${route.model}`],
          {
            environment: input.environment,
            provider: route.provider,
            model: route.model,
            dailyCapUsd: PROVIDER_PACKAGE.dailyCapUsd,
            monthlyCapUsd: PROVIDER_PACKAGE.monthlyCapUsd,
            budgetVersion: state.budgetVersion,
            budgetApprovalId: state.budgetApprovalId,
          }, nowMs));
      const budgetsExact = PROVIDER_PACKAGE.routes.every((route) => {
        const budget = state.providerBudgets?.[route.provider];
        return budget?.dailyCapUsd === PROVIDER_PACKAGE.dailyCapUsd &&
          budget.monthlyCapUsd === PROVIDER_PACKAGE.monthlyCapUsd &&
          !budget.capBreached;
      });
      if (exactTotalBudget && approvalsValid && budgetsExact &&
          isProviderPackageRoutingControl(state.control)) {
        return {
          ok: true, reason: "provider-package-already-activated",
          alreadyActivated: true,
          budget: {
            dailyCapUsd: state.dailyCapUsd,
            monthlyCapUsd: state.monthlyCapUsd,
            budgetVersion: state.budgetVersion,
            budgetApprovalId: state.budgetApprovalId,
            capBreached: state.capBreached,
          },
          providerBudgets: status(),
          control: structuredClone(state.control),
          systemInstructionsApprovals: structuredClone(state.systemInstructionsApprovals ?? {}),
        };
      }

      const nowIso = new Date(nowMs).toISOString();
      const shortExpiry = new Date(nowMs + 15 * 60_000).toISOString();
      const approvalExpiry = new Date(nowMs + 30 * 24 * 3600_000).toISOString();
      const budgetVersion = exactTotalBudget
        ? state.budgetVersion : state.budgetVersion + 1;
      const budgetApprovalId = exactTotalBudget
        ? state.budgetApprovalId
        : `provider-package-budget-v${budgetVersion}-${input.approvalNonce}`;
      const adminApprovalId =
        `provider-package-admin-v${state.control.version + 1}-${input.approvalNonce}`;
      const instructionApprovalIds = PROVIDER_PACKAGE.routes.map((route) =>
        `provider-package-instructions-${route.provider}-${input.approvalNonce}`);
      if (state.approvals[adminApprovalId] ||
          instructionApprovalIds.some((id) => state.approvals[id]) ||
          (!exactTotalBudget && state.approvals[budgetApprovalId])) {
        return fail("provider-package-approval-id-conflict");
      }

      const approvedFacts: CapabilityFacts = structuredClone(input.facts);
      for (const route of PROVIDER_PACKAGE.routes) {
        approvedFacts.providers[route.provider] = { configured: true, approved: true };
        approvedFacts.models[`${route.provider}/${route.model}`] = {
          configured: true, approved: true,
        };
      }
      const candidate = applyCapabilities(buildProviderPackageControl(
        state.control, adminApprovalId, input.approvedByEmail, nowIso,
      ), approvedFacts);
      const validation = validateControlConfig(candidate);
      if (!validation.ok) return fail("provider-package-control-invalid");
      const configSha256 = brainControlConfigSha256(candidate);

      if (!exactTotalBudget) {
        state.approvals[budgetApprovalId] = {
          id: budgetApprovalId, scope: "budget",
          approvedBySubject: input.approvedBySubject,
          approvedByEmail: input.approvedByEmail,
          environment: input.environment,
          budgetVersion,
          dailyCapUsd: PROVIDER_PACKAGE.totalDailyCapUsd,
          monthlyCapUsd: PROVIDER_PACKAGE.totalMonthlyCapUsd,
          createdAtUtc: nowIso, expiresAtUtc: shortExpiry,
          consumedAtUtc: nowIso,
        };
        state.dailyCapUsd = PROVIDER_PACKAGE.totalDailyCapUsd;
        state.monthlyCapUsd = PROVIDER_PACKAGE.totalMonthlyCapUsd;
        state.budgetVersion = budgetVersion;
        state.budgetApprovalId = budgetApprovalId;
      }
      state.providerBudgets ??= {};
      state.systemInstructionsApprovals ??= {};
      PROVIDER_PACKAGE.routes.forEach((route, index) => {
        const existing = state.providerBudgets![route.provider];
        state.providerBudgets![route.provider] = {
          dailyCapUsd: PROVIDER_PACKAGE.dailyCapUsd,
          monthlyCapUsd: PROVIDER_PACKAGE.monthlyCapUsd,
          capBreached: existing?.capBreached ?? false,
          periods: existing?.periods ?? {},
        };
        const instructionsApprovalId = instructionApprovalIds[index];
        state.approvals[instructionsApprovalId] = {
          id: instructionsApprovalId, scope: "system-instructions",
          approvedBySubject: input.approvedBySubject,
          approvedByEmail: input.approvedByEmail,
          environment: input.environment,
          budgetVersion, budgetApprovalId,
          dailyCapUsd: PROVIDER_PACKAGE.dailyCapUsd,
          monthlyCapUsd: PROVIDER_PACKAGE.monthlyCapUsd,
          provider: route.provider,
          model: route.model,
          instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
          instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
          createdAtUtc: nowIso, expiresAtUtc: approvalExpiry,
        };
        state.systemInstructionsApprovals![`${route.provider}/${route.model}`] = {
          approvalId: instructionsApprovalId,
          approvedBySubject: input.approvedBySubject,
          approvedByEmail: input.approvedByEmail,
          environment: input.environment,
          provider: route.provider,
          model: route.model,
          instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
          instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
          dailyCapUsd: PROVIDER_PACKAGE.dailyCapUsd,
          monthlyCapUsd: PROVIDER_PACKAGE.monthlyCapUsd,
          budgetVersion, budgetApprovalId,
          expiresAtUtc: approvalExpiry,
        };
      });
      state.approvals[adminApprovalId] = {
        id: adminApprovalId, scope: "admin-control",
        approvedBySubject: input.approvedBySubject,
        approvedByEmail: input.approvedByEmail,
        environment: input.environment,
        configVersion: candidate.version, configSha256,
        createdAtUtc: nowIso, expiresAtUtc: shortExpiry,
        consumedAtUtc: nowIso,
      };
      state.controlHistory.push(structuredClone(state.control));
      if (state.controlHistory.length > 20) state.controlHistory.shift();
      state.control = candidate;
      this.appendAuditState(state, {
        requestId: adminApprovalId,
        userId: input.approvedBySubject,
        action: "admin-control",
        model: "angel-ai",
        decision: "allow",
        reason: "admin-control-updated",
      });
      return {
        ok: true, reason: "provider-package-activated", alreadyActivated: false,
        budget: {
          dailyCapUsd: state.dailyCapUsd,
          monthlyCapUsd: state.monthlyCapUsd,
          budgetVersion: state.budgetVersion,
          budgetApprovalId: state.budgetApprovalId,
          capBreached: state.capBreached,
        },
        providerBudgets: status(),
        control: structuredClone(state.control),
        systemInstructionsApprovals: structuredClone(state.systemInstructionsApprovals),
      };
    });
  }

  // One authenticated operator action, one serialized Durable
  // mutation: budget approval + exact caps, System Instructions v4
  // approval, Admin approval + Spark primary control, and audit.
  // Server capability facts must already prove the Meta key and
  // Cloudflare Gateway token are configured; this method grants the
  // approval fact only inside the same atomic state transition.
  activateLayer2B(input: {
    approvedBySubject: string;
    approvedByEmail: string;
    environment: string;
    approvalNonce: string;
    facts: CapabilityFacts;
  }, nowMs = Date.now()): Promise<Layer2BActivationResult> {
    return this.run((state): Layer2BActivationResult => {
      const fail = (reason: string): Layer2BActivationResult => ({
        ok: false, reason, alreadyActivated: false,
        budget: {
          dailyCapUsd: state.dailyCapUsd,
          monthlyCapUsd: state.monthlyCapUsd,
          budgetVersion: state.budgetVersion,
          budgetApprovalId: state.budgetApprovalId,
          capBreached: state.capBreached,
        },
        control: structuredClone(state.control),
        systemInstructionsApproval: state.systemInstructionsApproval
          ? structuredClone(state.systemInstructionsApproval) : null,
      });
      if (input.environment !== "preview") return fail("layer2b-preview-only");
      if (!input.approvedBySubject || !input.approvedByEmail) {
        return fail("layer2b-operator-required");
      }
      if (!/^[a-z0-9][a-z0-9-]{7,47}$/.test(input.approvalNonce)) {
        return fail("layer2b-approval-nonce-invalid");
      }
      const providerFact = input.facts.providers[LAYER2B_PACKAGE.provider];
      const modelFact = input.facts.models[
        `${LAYER2B_PACKAGE.provider}/${LAYER2B_PACKAGE.model}`];
      if (!providerFact?.configured || !modelFact?.configured) {
        return fail("layer2b-provider-not-configured");
      }
      if (state.emergency.stopped || state.emergency.state !== "RUNNING") {
        return fail("emergency-stop");
      }
      if (state.activeRequestId) return fail("layer2b-request-active");
      if (state.capBreached) return fail("layer2b-cap-breached");

      const exactBudget = state.dailyCapUsd === LAYER2B_PACKAGE.dailyCapUsd &&
        state.monthlyCapUsd === LAYER2B_PACKAGE.monthlyCapUsd;
      const currentApproval = state.systemInstructionsApproval ?? undefined;
      const approvalValid = verifySystemInstructionsApproval(currentApproval, {
        environment: input.environment,
        provider: LAYER2B_PACKAGE.provider,
        model: LAYER2B_PACKAGE.model,
        dailyCapUsd: state.dailyCapUsd,
        monthlyCapUsd: state.monthlyCapUsd,
        budgetVersion: state.budgetVersion,
        budgetApprovalId: state.budgetApprovalId,
      }, nowMs);
      if (exactBudget && approvalValid && isLayer2BControl(state.control)) {
        return {
          ok: true, reason: "layer2b-already-activated",
          alreadyActivated: true,
          budget: {
            dailyCapUsd: state.dailyCapUsd,
            monthlyCapUsd: state.monthlyCapUsd,
            budgetVersion: state.budgetVersion,
            budgetApprovalId: state.budgetApprovalId,
            capBreached: state.capBreached,
          },
          control: structuredClone(state.control),
          systemInstructionsApproval: structuredClone(currentApproval!),
        };
      }

      const nowIso = new Date(nowMs).toISOString();
      const shortExpiry = new Date(nowMs + 15 * 60_000).toISOString();
      const approvalExpiry = new Date(
        nowMs + 30 * 24 * 3600_000).toISOString();
      const budgetVersion = exactBudget
        ? state.budgetVersion : state.budgetVersion + 1;
      const budgetApprovalId = exactBudget
        ? state.budgetApprovalId
        : `layer2b-budget-v${budgetVersion}-${input.approvalNonce}`;
      const adminApprovalId =
        `layer2b-admin-v${state.control.version + 1}-${input.approvalNonce}`;
      const instructionsApprovalId =
        `layer2b-instructions-v4-${input.approvalNonce}`;
      if (state.approvals[adminApprovalId] ||
          state.approvals[instructionsApprovalId] ||
          (!exactBudget && state.approvals[budgetApprovalId])) {
        return fail("layer2b-approval-id-conflict");
      }

      const approvedFacts: CapabilityFacts = structuredClone(input.facts);
      approvedFacts.providers[LAYER2B_PACKAGE.provider] = {
        configured: true, approved: true,
      };
      approvedFacts.models[
        `${LAYER2B_PACKAGE.provider}/${LAYER2B_PACKAGE.model}`] = {
        configured: true, approved: true,
      };
      const candidate = applyCapabilities(buildLayer2BControl(
        state.control, adminApprovalId, input.approvedByEmail, nowIso,
      ), approvedFacts);
      const validation = validateControlConfig(candidate);
      if (!validation.ok) return fail("layer2b-control-invalid");
      const configSha256 = brainControlConfigSha256(candidate);

      if (!exactBudget) {
        state.approvals[budgetApprovalId] = {
          id: budgetApprovalId, scope: "budget",
          approvedBySubject: input.approvedBySubject,
          approvedByEmail: input.approvedByEmail,
          environment: input.environment,
          budgetVersion,
          dailyCapUsd: LAYER2B_PACKAGE.dailyCapUsd,
          monthlyCapUsd: LAYER2B_PACKAGE.monthlyCapUsd,
          createdAtUtc: nowIso, expiresAtUtc: shortExpiry,
          consumedAtUtc: nowIso,
        };
        state.dailyCapUsd = LAYER2B_PACKAGE.dailyCapUsd;
        state.monthlyCapUsd = LAYER2B_PACKAGE.monthlyCapUsd;
        state.budgetVersion = budgetVersion;
        state.budgetApprovalId = budgetApprovalId;
      }
      state.approvals[instructionsApprovalId] = {
        id: instructionsApprovalId, scope: "system-instructions",
        approvedBySubject: input.approvedBySubject,
        approvedByEmail: input.approvedByEmail,
        environment: input.environment,
        budgetVersion, budgetApprovalId,
        dailyCapUsd: LAYER2B_PACKAGE.dailyCapUsd,
        monthlyCapUsd: LAYER2B_PACKAGE.monthlyCapUsd,
        provider: LAYER2B_PACKAGE.provider,
        model: LAYER2B_PACKAGE.model,
        instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
        instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
        createdAtUtc: nowIso, expiresAtUtc: approvalExpiry,
      };
      state.systemInstructionsApproval = {
        approvalId: instructionsApprovalId,
        approvedBySubject: input.approvedBySubject,
        approvedByEmail: input.approvedByEmail,
        environment: input.environment,
        provider: LAYER2B_PACKAGE.provider,
        model: LAYER2B_PACKAGE.model,
        instructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
        instructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
        dailyCapUsd: LAYER2B_PACKAGE.dailyCapUsd,
        monthlyCapUsd: LAYER2B_PACKAGE.monthlyCapUsd,
        budgetVersion, budgetApprovalId,
        expiresAtUtc: approvalExpiry,
      };
      state.approvals[adminApprovalId] = {
        id: adminApprovalId, scope: "admin-control",
        approvedBySubject: input.approvedBySubject,
        approvedByEmail: input.approvedByEmail,
        environment: input.environment,
        configVersion: candidate.version, configSha256,
        createdAtUtc: nowIso, expiresAtUtc: shortExpiry,
        consumedAtUtc: nowIso,
      };
      state.controlHistory.push(structuredClone(state.control));
      if (state.controlHistory.length > 20) state.controlHistory.shift();
      state.control = candidate;
      this.appendAuditState(state, {
        requestId: adminApprovalId,
        userId: input.approvedBySubject,
        action: "admin-control",
        model: LAYER2B_PACKAGE.model,
        decision: "allow",
        reason: "admin-control-updated",
      });
      return {
        ok: true, reason: "layer2b-activated", alreadyActivated: false,
        budget: {
          dailyCapUsd: state.dailyCapUsd,
          monthlyCapUsd: state.monthlyCapUsd,
          budgetVersion: state.budgetVersion,
          budgetApprovalId: state.budgetApprovalId,
          capBreached: state.capBreached,
        },
        control: structuredClone(state.control),
        systemInstructionsApproval:
          structuredClone(state.systemInstructionsApproval),
      };
    });
  }

  reserveAngelQuota(input: {
    id: string; userId: string; dailyCap: number; monthlyCap: number;
    provider?: string; environment?: string; scope?: string;
  }, nowMs = Date.now()) {
    return this.run((state) => {
      state.angelQuota ??= { periods: {}, reservations: {} };
      const existing = state.angelQuota.reservations[input.id];
      if (existing) return existing.state === "released-before-upstream" ? null : { ...existing };
      if (!input.id || !input.userId ||
          (input.provider !== undefined && input.provider !== "angel-ai") ||
          (input.environment !== undefined && input.environment !== "preview" && input.environment !== "production") ||
          (input.scope !== undefined && input.scope !== "chat") ||
          !Number.isInteger(input.dailyCap) || input.dailyCap < 1 || input.dailyCap > 1000 ||
          !Number.isInteger(input.monthlyCap) || input.monthlyCap < 1 || input.monthlyCap > 10000 ||
          input.monthlyCap < input.dailyCap ||
          state.emergency.stopped || state.emergency.state !== "RUNNING") return null;
      const { dayKey, monthKey } = periodKeys(nowMs);
      const dayUsed = state.angelQuota.periods[`d:${dayKey}`] ?? 0;
      const monthUsed = state.angelQuota.periods[`m:${monthKey}`] ?? 0;
      if (dayUsed >= input.dailyCap || monthUsed >= input.monthlyCap) return null;
      const reservation: AngelQuotaReservation = {
        id: input.id, userId: input.userId, dayKey, monthKey,
        state: "reserved", dailyCap: input.dailyCap, monthlyCap: input.monthlyCap,
        provider: input.provider ?? "angel-ai",
        environment: input.environment ?? "preview",
        scope: input.scope ?? "chat",
      };
      state.angelQuota.reservations[input.id] = reservation;
      state.angelQuota.periods[`d:${dayKey}`] = dayUsed + 1;
      state.angelQuota.periods[`m:${monthKey}`] = monthUsed + 1;
      return { ...reservation };
    });
  }
  markAngelQuota(id: string, next: "upstream-started" | "consumed" | "uncertain" | "released-before-upstream") {
    return this.run((state) => {
      state.angelQuota ??= { periods: {}, reservations: {} };
      const reservation = state.angelQuota.reservations[id];
      if (!reservation) return false;
      if (reservation.state === next) return true;
      if (reservation.state === "released-before-upstream") return false;
      if (next === "upstream-started") {
        // Only authorizeProviderStart may make this transition, in
        // the same mutation as final Admin/approval/budget checks.
        return false;
      }
      if (next === "consumed" && reservation.state !== "upstream-started") return false;
      if (reservation.state === "consumed") return false;
      if (next === "released-before-upstream") {
        if (reservation.state !== "reserved") return false;
        state.angelQuota.periods[`d:${reservation.dayKey}`] =
          Math.max(0, (state.angelQuota.periods[`d:${reservation.dayKey}`] ?? 1) - 1);
        state.angelQuota.periods[`m:${reservation.monthKey}`] =
          Math.max(0, (state.angelQuota.periods[`m:${reservation.monthKey}`] ?? 1) - 1);
      }
      // Uncertain/consumed upstream calls are never auto-refunded.
      reservation.state = next;
      return true;
    });
  }
  angelQuotaStatus(dailyCap: number, monthlyCap: number, nowMs = Date.now()) {
    return this.run((state) => {
      state.angelQuota ??= { periods: {}, reservations: {} };
      const { dayKey, monthKey } = periodKeys(nowMs);
      return {
        dailyCap, monthlyCap,
        dailyUsed: state.angelQuota.periods[`d:${dayKey}`] ?? 0,
        monthlyUsed: state.angelQuota.periods[`m:${monthKey}`] ?? 0,
        dayKey, monthKey,
      };
    });
  }

  snapshot() {
    return this.run((state) => JSON.parse(JSON.stringify(state)) as DurableState);
  }
}

// Durable Object wrapper + client. Binding is intentionally NOT
// provisioned in Layer 2A Integration (no paid resource). When Tri
// approves infrastructure, bind one namespace and route every budget,
// audit, idempotency, emergency and concurrency mutation through it.
// Internal routes require a server-only token; missing token fails
// closed for every mutation and snapshot.

export interface Layer2BActivationResult {
  ok: boolean;
  reason: string;
  alreadyActivated: boolean;
  budget: {
    dailyCapUsd: number; monthlyCapUsd: number;
    budgetVersion: number; budgetApprovalId: string;
    capBreached: boolean;
  };
  control: BrainControlConfig;
  systemInstructionsApproval: SystemInstructionsApproval | null;
}

export interface ProviderPackageActivationResult {
  ok: boolean;
  reason: string;
  alreadyActivated: boolean;
  budget: Layer2BActivationResult["budget"];
  providerBudgets: Record<string, ProviderBudgetState & {
    dailyHeldUsd: number; dailySpentUsd: number;
    monthlyHeldUsd: number; monthlySpentUsd: number;
  }>;
  control: BrainControlConfig;
  systemInstructionsApprovals: Record<string, SystemInstructionsApproval>;
}

export interface DurableAuthority {
  reserve(id: string, userId: string, estimateUsd: number, nowMs?: number,
    provider?: string, model?: string,
    binding?: ProviderStartBinding): Promise<unknown>;
  settle(id: string, actualUsd: number): Promise<unknown>;
  release(id: string): Promise<boolean>;
  markUncertain(id: string, reason?: "reservation-overrun" | "unpriced-billable" | "uncertain-dispatch"): Promise<boolean>;
  reconcile(id: string, actualUsd: number): Promise<unknown>;
  appendAudit(input: {
    requestId: string; userId: string; action: string; model: string;
    decision: string; reason: string;
  }): Promise<unknown>;
  auditCheckpoint(secret: string): Promise<{
    seq: number; lastHash: string; instructionsVersion: string; signature: string;
  }>;
  verifyAudit(
    checkpoint?: { seq: number; lastHash: string; instructionsVersion: string; signature: string },
    secret?: string,
  ): Promise<boolean>;
  verifyAuditPrefix(
    checkpoint: { seq: number; lastHash: string; instructionsVersion: string; signature: string },
    secret: string,
  ): Promise<boolean>;
  verifyAuditPrefixHash(
    checkpoint: { seq: number; lastHash: string; instructionsVersion: string },
  ): Promise<boolean>;
  claimIdempotency(
    userId: string, key: string, digest: string, requestId: string,
    ttlMs: number, nowMs?: number,
  ): Promise<{ ok: boolean; replay: boolean; requestId: string; state: string }>;
  setIdempotencyState(
    userId: string, key: string,
    next: "executing" | "pending-reconciliation" | "completed",
  ): Promise<boolean>;
  setEmergencyStop(stopped: boolean, reason?: string): Promise<EmergencyStatus>;
  emergency(): Promise<EmergencyStatus>;
  beginEmergencyResume(input: {
    approvalId: string; subject: string; email: string; environment: string;
    reason?: string;
  }): Promise<EmergencyStatus | null>;
  completeEmergencyResume(resumeTransactionId: string, resumeGeneration: number): Promise<EmergencyStatus | null>;
  abortEmergencyResume(resumeTransactionId: string, resumeGeneration: number, reason?: string): Promise<EmergencyStatus>;
  claimExecution(requestId: string): Promise<boolean>;
  authorizeProviderStart(input: ProviderStartAuthorizationInput):
    Promise<{ authorized: boolean; reason: string }>;
  releaseExecution(requestId: string): Promise<boolean>;
  createApproval(input: Omit<ApprovalRecord, "createdAtUtc" | "consumedAtUtc">): Promise<ApprovalRecord | null>;
  consumeEmergencyResumeApproval(input: {
    approvalId: string; subject: string; email: string; environment: string;
  }): Promise<boolean>;
  updateBudget(input: {
    dailyCapUsd: number; monthlyCapUsd: number; version: number;
    approvalId: string; approvedBySubject: string; approvedByEmail: string;
    environment: string;
  }): Promise<unknown>;
  getControl(facts: CapabilityFacts): Promise<BrainControlConfig>;
  updateControl(input: {
    expectedVersion: number; approvalId: string;
    approvedBySubject: string; approvedByEmail: string; environment: string;
    config: BrainControlConfig; facts: CapabilityFacts;
  }): Promise<BrainControlConfig | null>;
  rollbackControl(input: {
    expectedVersion: number; approvalId: string;
    approvedBySubject: string; approvedByEmail: string; environment: string;
    facts: CapabilityFacts;
  }): Promise<BrainControlConfig | null>;
  layer2bStatus(): Promise<{
    budget: Layer2BActivationResult["budget"];
    control: BrainControlConfig;
    emergency: EmergencyStatus;
    activeRequestId: string | null;
    systemInstructionsApproval: SystemInstructionsApproval | null;
  }>;
  activateLayer2B(input: {
    approvedBySubject: string; approvedByEmail: string;
    environment: string; approvalNonce: string;
    facts: CapabilityFacts;
  }): Promise<Layer2BActivationResult>;
  providerPackageStatus(): Promise<{
    budget: Layer2BActivationResult["budget"];
    providerBudgets: ProviderPackageActivationResult["providerBudgets"];
    control: BrainControlConfig;
    emergency: EmergencyStatus;
    activeRequestId: string | null;
    systemInstructionsApprovals: Record<string, SystemInstructionsApproval>;
  }>;
  activateProviderPackage(input: {
    approvedBySubject: string; approvedByEmail: string;
    environment: string; approvalNonce: string;
    facts: CapabilityFacts;
  }): Promise<ProviderPackageActivationResult>;
  reserveAngelQuota(input: {
    id: string; userId: string; dailyCap: number; monthlyCap: number;
    provider?: string; environment?: string; scope?: string;
  }, nowMs?: number): Promise<AngelQuotaReservation | null>;
  markAngelQuota(id: string, next: "upstream-started" | "consumed" | "uncertain" | "released-before-upstream"): Promise<boolean>;
  angelQuotaStatus(dailyCap: number, monthlyCap: number, nowMs?: number): Promise<{
    dailyCap: number; monthlyCap: number; dailyUsed: number; monthlyUsed: number;
    dayKey: string; monthKey: string;
  }>;
  snapshot(): Promise<DurableState>;
}

export class TriBrainStateDurableObject {
  private core: TriBrainDurableStateCore;
  constructor(
    state: { storage: DurableStorage },
    private env: Record<string, string | undefined> = {},
  ) {
    this.core = new TriBrainDurableStateCore(state.storage, {
      dailyCapUsd: Number(env.TRI_DAILY_BUDGET_USD ?? 0) || 0,
      monthlyCapUsd: Number(env.TRI_MONTHLY_BUDGET_USD ?? 0) || 0,
    });
  }
  async fetch(request: Request): Promise<Response> {
    const token = this.env.TRI_BRAIN_INTERNAL_TOKEN;
    if (!token || request.headers.get("x-tri-internal-token") !== token) {
      return Response.json({ ok: false, reason: "internal-auth-denied" }, { status: 403 });
    }
    const path = new URL(request.url).pathname;
    const body = request.method === "POST"
      ? await request.json().catch(() => ({})) as Record<string, any>
      : {};
    const json = (value: unknown) => Response.json({ ok: true, value });
    switch (path) {
      case "/snapshot": return json(await this.core.snapshot());
      case "/emergency": return json(await this.core.emergency());
      case "/emergency-stop":
        if (typeof body.stopped !== "boolean") {
          return Response.json({ ok: false, reason: "stopped-boolean-required" }, { status: 400 });
        }
        return json(await this.core.setEmergencyStop(body.stopped, String(body.reason ?? "operator-stop")));
      case "/approval-create": return json(await this.core.createApproval(body as Parameters<TriBrainDurableStateCore["createApproval"]>[0]));
      case "/approval-emergency-resume": return json(await this.core.consumeEmergencyResumeApproval(body as Parameters<TriBrainDurableStateCore["consumeEmergencyResumeApproval"]>[0]));
      case "/emergency-resume-begin": return json(await this.core.beginEmergencyResume(body as Parameters<TriBrainDurableStateCore["beginEmergencyResume"]>[0]));
      case "/emergency-resume-complete": return json(await this.core.completeEmergencyResume(String(body.resumeTransactionId ?? ""), Number(body.resumeGeneration)));
      case "/emergency-resume-abort": return json(await this.core.abortEmergencyResume(String(body.resumeTransactionId ?? ""), Number(body.resumeGeneration), String(body.reason ?? "operator-stop")));
      case "/reserve":
        return json(await this.core.reserve(String(body.id), String(body.userId), Number(body.estimateUsd), body.nowMs,
          typeof body.provider === "string" ? body.provider : undefined,
          typeof body.model === "string" ? body.model : undefined,
          body.binding && typeof body.binding === "object" ? body.binding : undefined));
      case "/settle": return json(await this.core.settle(String(body.id), Number(body.actualUsd)));
      case "/release": return json(await this.core.release(String(body.id)));
      case "/mark-uncertain": return json(await this.core.markUncertain(String(body.id), body.reason));
      case "/reconcile": return json(await this.core.reconcile(String(body.id), Number(body.actualUsd)));
      case "/audit": return json(await this.core.appendAudit(body as Parameters<TriBrainDurableStateCore["appendAudit"]>[0]));
      case "/audit-checkpoint": return json(await this.core.auditCheckpoint(String(body.secret ?? "")));
      case "/audit-verify": return json(await this.core.verifyAudit(body.checkpoint, body.secret));
      case "/audit-verify-prefix":
        return json(await this.core.verifyAuditPrefix(body.checkpoint, String(body.secret ?? "")));
      case "/audit-verify-prefix-hash":
        return json(await this.core.verifyAuditPrefixHash(body.checkpoint));
      case "/idempotency-claim":
        return json(await this.core.claimIdempotency(
          String(body.userId), String(body.key), String(body.digest),
          String(body.requestId), Number(body.ttlMs), body.nowMs,
        ));
      case "/idempotency-state":
        return json(await this.core.setIdempotencyState(String(body.userId), String(body.key), body.next));
      case "/execution-claim": return json(await this.core.claimExecution(String(body.requestId)));
      case "/provider-start-authorize":
        return json(await this.core.authorizeProviderStart(
          body as ProviderStartAuthorizationInput));
      case "/execution-release": return json(await this.core.releaseExecution(String(body.requestId)));
      case "/budget-update": return json(await this.core.updateBudget(body as Parameters<TriBrainDurableStateCore["updateBudget"]>[0]));
      case "/control-get": return json(await this.core.getControl(body.facts));
      case "/control-update": return json(await this.core.updateControl(body as Parameters<TriBrainDurableStateCore["updateControl"]>[0]));
      case "/control-rollback": return json(await this.core.rollbackControl(body as Parameters<TriBrainDurableStateCore["rollbackControl"]>[0]));
      case "/layer2b-status": return json(await this.core.layer2bStatus());
      case "/layer2b-activate": return json(await this.core.activateLayer2B(body as Parameters<TriBrainDurableStateCore["activateLayer2B"]>[0]));
      case "/provider-package-status": return json(await this.core.providerPackageStatus());
      case "/provider-package-activate": return json(await this.core.activateProviderPackage(body as Parameters<TriBrainDurableStateCore["activateProviderPackage"]>[0]));
      case "/angel-quota-reserve": return json(await this.core.reserveAngelQuota(body as Parameters<TriBrainDurableStateCore["reserveAngelQuota"]>[0], body.nowMs));
      case "/angel-quota-mark": return json(await this.core.markAngelQuota(String(body.id), body.next));
      case "/angel-quota-status": return json(await this.core.angelQuotaStatus(Number(body.dailyCap), Number(body.monthlyCap), body.nowMs));
      default:
        return Response.json({ ok: false, reason: "unknown-durable-route" }, { status: 404 });
    }
  }
}

// Separate checkpoint authority: different Durable Object class and
// namespace from audit/budget state, internal-token only.
export class TriBrainCheckpointDurableObject {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(
    private state: { storage: DurableStorage },
    private env: Record<string, string | undefined> = {},
  ) {}
  private run<T>(fn: () => Promise<T>): Promise<T> {
    const task = this.queue.then(fn, fn);
    this.queue = task.catch(() => undefined);
    return task;
  }
  async fetch(request: Request): Promise<Response> {
    const token = this.env.TRI_BRAIN_INTERNAL_TOKEN;
    if (!token || request.headers.get("x-tri-internal-token") !== token) {
      return Response.json({ ok: false, reason: "internal-auth-denied" }, { status: 403 });
    }
    const path = new URL(request.url).pathname;
    if (path === "/checkpoint-get") {
      return this.run(async () => {
        try {
          const value = await this.state.storage.get("audit-checkpoint");
          return Response.json({ ok: true, value: value ?? null });
        } catch {
          return Response.json(
            { ok: false, reason: "checkpoint-store-unavailable" },
            { status: 503 },
          );
        }
      });
    }
    if (path === "/checkpoint-put" && request.method === "POST") {
      const body = await request.json().catch(() => null) as Record<string, unknown> | null;
      if (!body || !Number.isInteger(body.seq) || Number(body.seq) < 0 ||
          typeof body.lastHash !== "string" || !body.lastHash ||
          typeof body.instructionsVersion !== "string" || !body.instructionsVersion ||
          typeof body.signature !== "string" || !body.signature) {
        return Response.json({ ok: false, reason: "checkpoint-invalid" }, { status: 400 });
      }
      const incoming = {
        seq: Number(body.seq),
        lastHash: body.lastHash,
        instructionsVersion: body.instructionsVersion,
        signature: body.signature,
      };
      // Serialize compare-and-put in this single checkpoint authority:
      // concurrent writers cannot interleave get and put, an older seq
      // can never overwrite a newer one, and the same seq with any
      // different signed content is a conflict. Identical retry is
      // idempotent so a lost response can recover safely.
      return this.run(async () => {
        try {
          const existing = await this.state.storage.get<typeof incoming>(
            "audit-checkpoint",
          );
          if (existing) {
            if (incoming.seq < existing.seq) {
              return Response.json(
                { ok: false, reason: "checkpoint-regression" },
                { status: 409 },
              );
            }
            if (incoming.seq === existing.seq) {
              const identical =
                incoming.lastHash === existing.lastHash &&
                incoming.instructionsVersion === existing.instructionsVersion &&
                incoming.signature === existing.signature;
              if (identical) return Response.json({ ok: true, value: true });
              // Explicit secret rotation may re-sign the exact same
              // seq/lastHash/instructionsVersion. The gateway only sets
              // this after verifying the hash-chain prefix and only
              // when rotation is approved server-side. Any hash change
              // at the same seq remains a conflict.
              const rotateSignature = body.rotateSignature === true &&
                incoming.lastHash === existing.lastHash &&
                incoming.instructionsVersion === existing.instructionsVersion;
              if (!rotateSignature) {
                return Response.json(
                  { ok: false, reason: "checkpoint-conflict" },
                  { status: 409 },
                );
              }
            }
          }
          await this.state.storage.put("audit-checkpoint", incoming);
          return Response.json({ ok: true, value: true });
        } catch {
          return Response.json(
            { ok: false, reason: "checkpoint-store-unavailable" },
            { status: 503 },
          );
        }
      });
    }
    return Response.json({ ok: false, reason: "unknown-checkpoint-route" }, { status: 404 });
  }
}

export interface DurableObjectStub {
  fetch(request: Request): Promise<Response>;
}

export class DurableStateClient implements DurableAuthority {
  constructor(
    private stub: DurableObjectStub,
    private internalToken: string,
  ) {}
  private async call<T>(path: string, body: Record<string, unknown> = {}): Promise<T> {
    if (!this.internalToken) throw new Error("durable-internal-token-required");
    const response = await this.stub.fetch(new Request(`https://tri-brain-state${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-tri-internal-token": this.internalToken,
      },
      body: JSON.stringify(body),
    }));
    const parsed = await response.json().catch(() => null) as
      { ok?: boolean; value?: T } | null;
    if (!response.ok || !parsed?.ok) throw new Error(`durable-state-call-failed:${path}`);
    return parsed.value as T;
  }
  reserve(id: string, userId: string, estimateUsd: number, nowMs?: number,
    provider?: string, model?: string, binding?: ProviderStartBinding) {
    return this.call("/reserve", { id, userId, estimateUsd, nowMs, provider, model, binding });
  }
  settle(id: string, actualUsd: number) { return this.call("/settle", { id, actualUsd }); }
  release(id: string) { return this.call<boolean>("/release", { id }); }
  markUncertain(id: string, reason?: "reservation-overrun" | "unpriced-billable" | "uncertain-dispatch") { return this.call<boolean>("/mark-uncertain", { id, reason }); }
  reconcile(id: string, actualUsd: number) {
    return this.call("/reconcile", { id, actualUsd });
  }
  appendAudit(input: Parameters<DurableAuthority["appendAudit"]>[0]) {
    return this.call("/audit", { ...input });
  }
  auditCheckpoint(secret: string) {
    return this.call<Awaited<ReturnType<DurableAuthority["auditCheckpoint"]>>>(
      "/audit-checkpoint", { secret },
    );
  }
  verifyAudit(
    checkpoint?: Parameters<DurableAuthority["verifyAudit"]>[0],
    secret?: string,
  ) {
    return this.call<boolean>("/audit-verify", { checkpoint, secret });
  }
  verifyAuditPrefix(
    checkpoint: Parameters<DurableAuthority["verifyAuditPrefix"]>[0],
    secret: string,
  ) {
    return this.call<boolean>("/audit-verify-prefix", { checkpoint, secret });
  }
  verifyAuditPrefixHash(
    checkpoint: Parameters<DurableAuthority["verifyAuditPrefixHash"]>[0],
  ) {
    return this.call<boolean>("/audit-verify-prefix-hash", { checkpoint });
  }
  claimIdempotency(
    userId: string, key: string, digest: string, requestId: string,
    ttlMs: number, nowMs?: number,
  ) {
    return this.call<Awaited<ReturnType<DurableAuthority["claimIdempotency"]>>>(
      "/idempotency-claim", { userId, key, digest, requestId, ttlMs, nowMs },
    );
  }
  setIdempotencyState(
    userId: string, key: string,
    next: "executing" | "pending-reconciliation" | "completed",
  ) {
    return this.call<boolean>("/idempotency-state", { userId, key, next });
  }
  setEmergencyStop(stopped: boolean, reason = "operator-stop") {
    return this.call<EmergencyStatus>("/emergency-stop", { stopped, reason });
  }
  emergency() {
    return this.call<EmergencyStatus>("/emergency");
  }
  beginEmergencyResume(input: Parameters<DurableAuthority["beginEmergencyResume"]>[0]) {
    return this.call<EmergencyStatus | null>("/emergency-resume-begin", { ...input });
  }
  completeEmergencyResume(resumeTransactionId: string, resumeGeneration: number) {
    return this.call<EmergencyStatus | null>("/emergency-resume-complete", { resumeTransactionId, resumeGeneration });
  }
  abortEmergencyResume(resumeTransactionId: string, resumeGeneration: number, reason = "operator-stop") {
    return this.call<EmergencyStatus>("/emergency-resume-abort", { resumeTransactionId, resumeGeneration, reason });
  }
  claimExecution(requestId: string) {
    return this.call<boolean>("/execution-claim", { requestId });
  }
  authorizeProviderStart(input: ProviderStartAuthorizationInput) {
    return this.call<{ authorized: boolean; reason: string }>(
      "/provider-start-authorize", { ...input });
  }
  releaseExecution(requestId: string) {
    return this.call<boolean>("/execution-release", { requestId });
  }
  createApproval(input: Parameters<DurableAuthority["createApproval"]>[0]) {
    return this.call<ApprovalRecord | null>("/approval-create", { ...input });
  }
  consumeEmergencyResumeApproval(input: Parameters<DurableAuthority["consumeEmergencyResumeApproval"]>[0]) {
    return this.call<boolean>("/approval-emergency-resume", { ...input });
  }
  updateBudget(input: Parameters<DurableAuthority["updateBudget"]>[0]) {
    return this.call("/budget-update", { ...input });
  }
  getControl(facts: CapabilityFacts) {
    return this.call<BrainControlConfig>("/control-get", { facts });
  }
  updateControl(input: Parameters<DurableAuthority["updateControl"]>[0]) {
    return this.call<BrainControlConfig | null>("/control-update", { ...input });
  }
  rollbackControl(input: Parameters<DurableAuthority["rollbackControl"]>[0]) {
    return this.call<BrainControlConfig | null>("/control-rollback", { ...input });
  }
  layer2bStatus() {
    return this.call<Awaited<ReturnType<DurableAuthority["layer2bStatus"]>>>(
      "/layer2b-status",
    );
  }
  activateLayer2B(input: Parameters<DurableAuthority["activateLayer2B"]>[0]) {
    return this.call<Layer2BActivationResult>("/layer2b-activate", { ...input });
  }
  providerPackageStatus() {
    return this.call<Awaited<ReturnType<DurableAuthority["providerPackageStatus"]>>>(
      "/provider-package-status",
    );
  }
  activateProviderPackage(input: Parameters<DurableAuthority["activateProviderPackage"]>[0]) {
    return this.call<ProviderPackageActivationResult>("/provider-package-activate", { ...input });
  }
  reserveAngelQuota(input: Parameters<DurableAuthority["reserveAngelQuota"]>[0], nowMs?: number) {
    return this.call<AngelQuotaReservation | null>("/angel-quota-reserve", { ...input, nowMs });
  }
  markAngelQuota(id: string, next: "upstream-started" | "consumed" | "uncertain" | "released-before-upstream") {
    return this.call<boolean>("/angel-quota-mark", { id, next });
  }
  angelQuotaStatus(dailyCap: number, monthlyCap: number, nowMs?: number) {
    return this.call<Awaited<ReturnType<DurableAuthority["angelQuotaStatus"]>>>(
      "/angel-quota-status", { dailyCap, monthlyCap, nowMs },
    );
  }
  snapshot() { return this.call<DurableState>("/snapshot"); }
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
// Layer 2A Integration: System Instructions v4 are loaded server-side
// into every provider request, input limits include instructions and
// context, usage is collected for settlement, and the API key is sent
// only to an exact allowlisted endpoint origin. Disabled by default:
// no approval, no key, or budget 0 means no call. The exact API model
// identifier must come from verified account access at Layer 2B.

export interface SystemInstructionsApproval {
  approvalId: string;
  approvedBySubject: string;
  approvedByEmail: string;
  environment: string;
  provider: string;
  model: string;
  instructionsVersion: string;
  instructionsSha256: string;
  dailyCapUsd: number;
  monthlyCapUsd: number;
  budgetVersion: number;
  budgetApprovalId: string;
  expiresAtUtc: string;
}
export function verifySystemInstructionsApproval(
  approval: SystemInstructionsApproval | undefined,
  expected: { environment: string; provider: string; model: string;
    dailyCapUsd: number; monthlyCapUsd: number;
    budgetVersion?: number; budgetApprovalId?: string },
  nowMs = Date.now(),
): boolean {
  if (!approval) return false;
  const durableBudgetBound =
    expected.budgetVersion !== undefined || expected.budgetApprovalId !== undefined;
  return Boolean(approval.approvalId && approval.approvedBySubject &&
    approval.approvedByEmail &&
    approval.environment === expected.environment &&
    approval.provider === expected.provider && approval.model === expected.model &&
    approval.instructionsVersion === SYSTEM_INSTRUCTIONS_VERSION &&
    approval.instructionsSha256 === SYSTEM_INSTRUCTIONS_SHA256 &&
    validAmount(approval.dailyCapUsd) && validAmount(approval.monthlyCapUsd) &&
    Number.isInteger(approval.budgetVersion) && approval.budgetApprovalId &&
    (durableBudgetBound
      ? approval.dailyCapUsd === expected.dailyCapUsd &&
        approval.monthlyCapUsd === expected.monthlyCapUsd &&
        approval.budgetVersion === expected.budgetVersion &&
        approval.budgetApprovalId === expected.budgetApprovalId
      : expected.dailyCapUsd <= approval.dailyCapUsd &&
        expected.monthlyCapUsd <= approval.monthlyCapUsd) &&
    Date.parse(approval.expiresAtUtc) > nowMs);
}

export interface MuseSparkAdapterConfig {
  enabled: boolean;
  providerApproved: boolean;
  budgetApproved: boolean;
  systemInstructionsApproved: boolean;
  systemInstructionsApproval?: SystemInstructionsApproval;
  environment?: string;
  dailyCapUsd?: number;
  monthlyCapUsd?: number;
  budgetVersion?: number;
  budgetApprovalId?: string;
  apiKey?: string;
  modelId?: string;
  endpoint?: string;
  gatewayUrl?: string;
  gatewayAuthToken?: string;
  providerAllowlist: readonly string[];
  modelAllowlist: readonly string[];
  endpointOriginAllowlist: readonly string[];
  maxInputTokens: number;
  maxOutputTokens: number;
}

export function verifyMuseSparkAdapterConfig(
  config: MuseSparkAdapterConfig,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!validTokenLimit(config.maxInputTokens, PILOT_MAX_INPUT_TOKENS)) {
    errors.push("input-limit-invalid-or-exceeds-pilot");
  }
  if (!validTokenLimit(config.maxOutputTokens, PILOT_MAX_OUTPUT_TOKENS)) {
    errors.push("output-limit-invalid-or-exceeds-pilot");
  }
  if (!config.providerAllowlist.includes("meta-model-api")) {
    errors.push("provider-not-in-allowlist");
  }
  if (config.enabled) {
    if (!config.providerApproved) errors.push("provider-not-approved");
    if (!config.budgetApproved) errors.push("budget-not-approved");
    if (!config.systemInstructionsApproved || !verifySystemInstructionsApproval(
      config.systemInstructionsApproval,
      { environment: config.environment ?? "", provider: "meta-model-api",
        model: "muse-spark-1.3", dailyCapUsd: config.dailyCapUsd ?? Infinity,
        monthlyCapUsd: config.monthlyCapUsd ?? Infinity,
        budgetVersion: config.budgetVersion,
        budgetApprovalId: config.budgetApprovalId },
    )) {
      errors.push("system-instructions-approval-record-invalid");
    }
    if (!config.apiKey) errors.push("api-key-not-configured");
    if (!config.modelId) errors.push("verified-model-id-required");
    if (config.modelId && !config.modelAllowlist.includes(config.modelId)) {
      errors.push("model-not-in-allowlist");
    }
    const url = config.gatewayUrl ?? config.endpoint ?? "";
    if (!url) errors.push("endpoint-required");
    else {
      let parsed: URL | null = null;
      try { parsed = new URL(url); } catch { /* handled below */ }
      if (!parsed || parsed.protocol !== "https:") {
        errors.push("https-endpoint-required");
      } else if (!config.endpointOriginAllowlist.includes(parsed.origin)) {
        errors.push("endpoint-origin-not-in-allowlist");
      }
      if (config.gatewayUrl && !config.gatewayAuthToken) {
        errors.push("gateway-authentication-token-required");
      }
    }
  }
  return { ok: errors.length === 0, errors };
}

export interface MuseSparkIntegratedAdapter extends IntegratedProviderAdapter {
  stream(message: string, signal?: AbortSignal): AsyncGenerator<string>;
}

export function createMuseSparkAdapter(
  config: MuseSparkAdapterConfig,
  fetchImpl: typeof fetch = fetch,
): MuseSparkIntegratedAdapter {
  async function* streamEvents(
    request: ProviderRequest,
  ): AsyncGenerator<ProviderEvent> {
    const check = verifyMuseSparkAdapterConfig(config);
    if (!config.enabled || !check.ok) {
      throw new Error(`muse-spark-adapter-locked:${check.errors.join(",") || "disabled"}`);
    }
    if (request.provider !== "meta-model-api" || request.model !== "muse-spark-1.3") {
      throw new Error("muse-spark-route-not-approved");
    }
    if (request.systemInstructionsVersion !== SYSTEM_INSTRUCTIONS_VERSION ||
        request.systemInstructionsSha256 !== SYSTEM_INSTRUCTIONS_SHA256 ||
        request.systemInstructions !== canonicalInstructions()) {
      throw new Error("system-instructions-version-mismatch");
    }
    if (!validTokenLimit(request.maxInputTokens, PILOT_MAX_INPUT_TOKENS) ||
        !validTokenLimit(request.maxOutputTokens, PILOT_MAX_OUTPUT_TOKENS) ||
        request.maxInputTokens > config.maxInputTokens ||
        request.maxOutputTokens > config.maxOutputTokens) {
      throw new Error("token-limit-invalid");
    }
    const estimatedInput = estimateProviderInputTokens(request);
    if (estimatedInput > request.maxInputTokens) {
      throw new Error("input-token-limit-exceeded");
    }
    const url = config.gatewayUrl ?? config.endpoint!;
    const response = await fetchImpl(url, {
      method: "POST",
      signal: request.signal,
      redirect: "manual", // never follow redirects with the API key
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
        ...(config.gatewayUrl
          ? { "cf-aig-authorization": `Bearer ${config.gatewayAuthToken}` }
          : {}),
        ...CF_AI_GATEWAY_HEADERS,
      },
      body: JSON.stringify({
        model: config.modelId,
        stream: true,
        // Meta omits usage from streamed responses unless requested.
        stream_options: { include_usage: true },
        max_completion_tokens: request.maxOutputTokens,
        messages: [
          { role: "developer", content: request.systemInstructions },
          ...(request.context
            ? [{ role: "user", content: `[Ngữ cảnh được phép]\n${request.context}` }]
            : []),
          { role: "user", content: request.userMessage },
        ],
      }),
    });
    if (response.status >= 300 && response.status < 400) {
      throw new Error("muse-spark-redirect-blocked");
    }
    if (!response.ok || !response.body) {
      throw new Error(`muse-spark-upstream-${response.status}`);
    }
    const providerRequestId =
      response.headers.get("x-request-id") ??
      response.headers.get("cf-ray") ??
      "";
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let usage: ProviderUsage | undefined;
    let finishReason = "";
    let outputText = "";
    const parseLine = (line: string): string => {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) return "";
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") return "";
      try {
        const parsed = JSON.parse(data) as Record<string, any>;
        const choice = parsed.choices?.[0];
        if (typeof choice?.finish_reason === "string") {
          finishReason = choice.finish_reason;
        }
        const rawUsage = parsed.usage;
        if (rawUsage && typeof rawUsage === "object") {
          const inputTokens = Number(rawUsage.prompt_tokens ?? rawUsage.input_tokens);
          const outputTokens = Number(
            rawUsage.completion_tokens ?? rawUsage.output_tokens,
          );
          const total = Number(rawUsage.total_tokens);
          const cachedInputTokens = Number(
            rawUsage.prompt_tokens_details?.cached_tokens ??
            rawUsage.input_tokens_details?.cached_tokens ?? 0,
          );
          const candidate: ProviderUsage = {
            inputTokens,
            cachedInputTokens,
            outputTokens,
            billableTokens: Number.isFinite(total)
              ? total
              : inputTokens + outputTokens,
            providerRequestId:
              String(parsed.id ?? providerRequestId ?? ""),
            finishReason: finishReason || "stop",
            settlement: "SETTLED",
          };
          if (validUsage(candidate)) usage = candidate;
        }
        const text =
          choice?.delta?.content ?? parsed.delta?.text ?? parsed.output_text ?? "";
        return typeof text === "string" ? text : "";
      } catch {
        return ""; // never emit raw upstream data
      }
    };
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const text = parseLine(line);
          if (text) {
            outputText += text;
            yield { type: "delta", text };
          }
        }
      }
      if (buffer.trim()) {
        const text = parseLine(buffer);
        if (text) {
          outputText += text;
          yield { type: "delta", text };
        }
      }
    } finally {
      try { await reader.cancel(); } catch { /* upstream already closed */ }
    }
    // Missing or invalid usage is never settled as 0: the gateway
    // keeps the reservation in PENDING_RECONCILIATION.
    yield {
      type: "usage",
      usage: usage ?? {
        inputTokens: estimatedInput,
        outputTokens: 0,
        billableTokens: estimatedInput,
        providerRequestId: providerRequestId || `unverified-${request.requestId}`,
        finishReason: finishReason || "usage-missing",
        settlement: "PENDING_RECONCILIATION",
        usageKind: "estimated",
        usageVerification: "unverified",
        billingReconciliation: "pending-provider-billing",
      },
    };
    void outputText;
  }

  return {
    name: "meta-model-api",
    model: "muse-spark-1.3",
    streamEvents,
    async *stream(message: string, signal?: AbortSignal) {
      // Legacy module-test surface: still routes through the same
      // System Instructions, limits and usage contract.
      for await (const event of streamEvents({
        requestId: "legacy-adapter-check",
        provider: "meta-model-api",
        model: "muse-spark-1.3",
        systemInstructions: canonicalInstructions(),
        systemInstructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
        systemInstructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
        userMessage: message,
        context: "",
        maxInputTokens: config.maxInputTokens,
        maxOutputTokens: config.maxOutputTokens,
        signal,
      })) {
        if (event.type === "delta") yield event.text;
      }
    },
  };
}

// Maximum reservable cost for one approved pilot call, from the
// verified price table. Unknown model prices fail closed (Infinity).
export { estimateUsageCostUsd, maxReservedCostUsd };
export function maxCallCostUsd(
  model: string,
  inputTokens: number,
  maxOutputTokens: number,
  cachedInputTokens = 0,
  cacheWriteTokens = 0,
): number {
  return estimateCostUsd(
    model, inputTokens, maxOutputTokens, cachedInputTokens, cacheWriteTokens,
  );
}
