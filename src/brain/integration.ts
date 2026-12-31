// TRI Brain Layer 2A Integration - unified execution path (28/12/2026)
// One POST /api/chat path: Real Auth JWT -> Policy -> Durable
// Idempotency -> Model Router -> Durable Cost Governor reserve ->
// Emergency Stop recheck -> Provider Adapter (System Instructions v4
// server-side) -> SSE -> Usage Settlement -> Durable Audit + external
// checkpoint. Mock/Simulation provider, model budget 0 USD, Preview only.
// No real key, paid resource, real data, or production chat.

import {
  SYSTEM_INSTRUCTIONS_SHA256,
  SYSTEM_INSTRUCTIONS_VERSION,
  canonicalInstructions,
  environmentGuard,
  evaluatePolicy,
  sha256Hex,
  type GatewayContext,
  type RequestStatus,
} from "./gateway";
import {
  verifyAccessWithJwks,
  verifySystemInstructionsApproval,
  type AccessPrincipal,
  type CloudflareAccessConfig,
  type DurableAuthority,
  type EmergencyStatus,
  type JwksCache,
  type SystemInstructionsApproval,
} from "./layer2a";
import {
  createAngelAiProvider,
  deterministicTriIdentityResponse,
  PILOT_MAX_INPUT_TOKENS,
  PILOT_MAX_OUTPUT_TOKENS,
  estimateProviderInputTokens,
  estimateTokensConservative,
  validTokenLimit,
  validUsage,
  type IntegratedProviderAdapter,
  type ProviderUsage,
} from "./provider";
import { estimateUsageCostUsd, maxReservedCostUsd } from "./layer2a";
import {
  PROVIDER_PACKAGE,
  isProviderPackageRoutingControl,
  migrateAngelPreviewControl,
  selectFallback,
  selectRoute,
  type CapabilityFacts,
} from "./admin-control";
import {
  classifyTriRoute,
  identityTriRoute,
  manualTriRoute,
  type TriRoutingDecision,
} from "./model-router";

export const INTEGRATION_LAYER = "layer-2a-integration-simulation-provider";

export interface IntegratedRoute {
  provider: string;
  model: string;
  priceModel: string;
}

// Model Router: free rules only in pilot. Exactly one approved route
// per deployment configuration; no automatic fallback, Wonder locked.
export function routeIntegratedModel(
  requested: string,
  approved: IntegratedRoute,
): IntegratedRoute | null {
  if (/wonder/i.test(requested)) return null;
  if (requested !== approved.model && requested !== "auto") return null;
  return approved;
}

export interface CheckpointStore {
  get(): Promise<{
    seq: number; lastHash: string;
    instructionsVersion: string; signature: string;
  } | null>;
  put(checkpoint: {
    seq: number; lastHash: string;
    instructionsVersion: string; signature: string;
  }, options?: { rotateSignature?: boolean }): Promise<void>;
}

export interface IntegratedGatewayDeps {
  authority: DurableAuthority;
  provider: IntegratedProviderAdapter;
  providers?: Record<string, IntegratedProviderAdapter>;
  controlFacts?: CapabilityFacts;
  route: IntegratedRoute;
  accessConfig?: CloudflareAccessConfig;
  jwksCache?: { current: JwksCache | null };
  jwksFetch?: typeof fetch;
  // Test-only identity injection is explicit and never derived from
  // request headers. Production/Preview wiring uses Access JWT.
  authenticateOverride?: (
    headers: Headers,
  ) => Promise<AccessPrincipal | null>;
  checkpointSecret?: string;
  checkpointStore?: CheckpointStore;
  // One-time server-side approval to re-sign an existing checkpoint
  // after secret rotation. Never set from a user request.
  checkpointSecretRotationApproved?: boolean;
  environment?: string;
  systemInstructionsApproval?: SystemInstructionsApproval;
  systemInstructionsApprovals?: Record<string, SystemInstructionsApproval>;
  maxInputTokens?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  angelQuota?: { dailyCap: number; monthlyCap: number };
  cleanupTimeoutMs?: number;
  idempotencyTtlMs?: number;
  onStep?: (step: string) => void;
}

export interface IntegratedChatRequest {
  message: string;
  context?: string;
  action?: string;
  model?: string;
  previousRoute?: string;
  maxOutputTokens?: number;
  idempotencyKey: string;
  historyPartition?: unknown;
  // Deliberately ignored if present: users never choose provider URL,
  // provider, system instructions, or budget.
  endpoint?: unknown;
  systemInstructions?: unknown;
}

export interface IntegratedResult {
  status: number;
  requestId: string;
  body?: Record<string, unknown>;
  stream?: AsyncGenerator<string>;
  getState?: () => RequestStatus | undefined;
  getUsage?: () => ProviderUsage | undefined;
  getFailureReason?: () => string | undefined;
  cancel?: () => void;
  historyPartition?: string;
  routing?: TriRoutingDecision;
}

type AuditCheckpoint = Awaited<ReturnType<CheckpointStore["get"]>>;

async function storedCheckpointIsAcceptable(
  authority: DurableAuthority,
  store: CheckpointStore,
  secret: string,
  desired: NonNullable<AuditCheckpoint>,
): Promise<boolean> {
  const stored = await store.get();
  if (!stored) return false;
  if (stored.seq === desired.seq) {
    return stored.lastHash === desired.lastHash &&
      stored.instructionsVersion === desired.instructionsVersion &&
      stored.signature === desired.signature &&
      await authority.verifyAudit(stored, secret);
  }
  // A concurrent writer may have advanced both audit and checkpoint.
  // Accept only a newer signed checkpoint that is a verified prefix
  // of the current audit chain; never accept regression or conflict.
  return stored.seq > desired.seq &&
    await authority.verifyAuditPrefix(stored, secret);
}

// Write the current signed checkpoint with bounded recovery. If the
// first put response is lost or fails after audit append, read back:
// an identical/newer valid checkpoint completes recovery, a lagging
// checkpoint gets exactly one retry, then the caller fails closed.
export async function writeAuditCheckpoint(
  authority: DurableAuthority,
  store: CheckpointStore,
  secret: string,
  options: { rotateSignature?: boolean } = {},
): Promise<void> {
  if (!secret) throw new Error("audit-checkpoint-required");
  const desired = await authority.auditCheckpoint(secret);
  try {
    await store.put(desired, options);
  } catch {
    if (await storedCheckpointIsAcceptable(authority, store, secret, desired)) {
      return;
    }
    await store.put(desired, options);
  }
  if (!(await storedCheckpointIsAcceptable(authority, store, secret, desired))) {
    throw new Error("audit-checkpoint-verify-failed");
  }
}

// Startup/admin recovery. A lagging signed checkpoint that matches a
// verified audit prefix is advanced before new execution. A missing
// checkpoint with a non-empty audit, a checkpoint ahead of audit, or
// any hash/signature mismatch fails closed for operator recovery;
// recovery never silently blesses an unverifiable audit tail.
export async function recoverAuditCheckpoint(
  authority: DurableAuthority,
  store: CheckpointStore,
  secret: string,
  options: { allowSecretRotation?: boolean } = {},
): Promise<void> {
  if (!secret) throw new Error("audit-checkpoint-required");
  const [existing, current] = await Promise.all([
    store.get(),
    authority.auditCheckpoint(secret),
  ]);
  if (!existing) {
    if (current.seq !== 0) {
      // Production bootstrap recovery: the first Admin GET can migrate
      // control and append audit seq 1 before any checkpoint exists.
      // Only the explicit server-side rotation/recovery approval may
      // bootstrap that missing checkpoint, and only after the full
      // audit hash chain verifies. Without approval this remains
      // fail closed; a broken chain is never blessed.
      if (!options.allowSecretRotation ||
          !(await authority.verifyAudit(undefined, secret))) {
        throw new Error("audit-checkpoint-missing");
      }
    }
    await writeAuditCheckpoint(authority, store, secret);
    return;
  }
  if (existing.seq > current.seq) {
    throw new Error("audit-checkpoint-invalid");
  }
  if (await authority.verifyAuditPrefix(existing, secret)) {
    if (existing.seq < current.seq) {
      await writeAuditCheckpoint(authority, store, secret);
    }
    return;
  }
  // Approved secret rotation: the old HMAC cannot verify, but the
  // stored seq/lastHash/instructionsVersion must still match the
  // verified audit hash-chain prefix before re-signing. A hash
  // mismatch remains fail closed even during rotation.
  if (!options.allowSecretRotation ||
      !(await authority.verifyAuditPrefixHash(existing))) {
    throw new Error("audit-checkpoint-invalid");
  }
  await writeAuditCheckpoint(authority, store, secret, {
    rotateSignature: existing.seq === current.seq,
  });
}

function safeFailureReason(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  return /^(angel-ai-(?:http-\d{3}(?:-[a-z0-9][a-z0-9_-]{0,47})?|empty-response|request-failed|key-missing|error-[a-z0-9][a-z0-9_-]{0,47})|provider-(?:http-\d{3}(?:-[a-z0-9][a-z0-9_-]{0,47})?|empty-response|request-failed|gateway-token-missing|gateway-url-invalid|redirect-blocked|route-not-approved|token-limit-invalid|input-token-limit-exceeded)|provider-timeout|aborted)$/
    .test(message) ? message : "provider-error";
}

export class IntegratedTriGateway {
  private states = new Map<string, RequestStatus>();
  private usages = new Map<string, ProviderUsage>();
  private failureReasons = new Map<string, string>();
  providerCalls = 0;

  constructor(private deps: IntegratedGatewayDeps) {}

  private step(name: string) {
    this.deps.onStep?.(name);
  }

  async authenticateSession(
    hostname: string,
    headers: Headers,
    context: GatewayContext = {},
  ): Promise<{ ok: boolean; status: number; body: Record<string, unknown> }> {
    const guard = environmentGuard(hostname, context);
    if (!guard.ok) return { ok: false, status: 503, body: { ok: false, reason: guard.reason } };
    let principal: AccessPrincipal | null = null;
    try {
      principal = this.deps.authenticateOverride
        ? await this.deps.authenticateOverride(headers)
        : await verifyAccessWithJwks(
            headers, this.deps.accessConfig,
            this.deps.jwksCache ?? { current: null }, this.deps.jwksFetch,
          );
    } catch { principal = null; }
    if (!principal) return { ok: false, status: 401, body: { ok: false, reason: "unauthenticated" } };
    // Safe diagnostic for the authenticated owner only: booleans,
    // caps and config version/approval id. Never secrets or email.
    let diagnostic: Record<string, unknown> | null = null;
    if (this.deps.controlFacts) {
      try {
        // Snapshot read only: getControl may migrate + append audit,
        // which must not happen during session bootstrap.
        const snapshot = await this.deps.authority.snapshot() as unknown as {
          control: Parameters<typeof migrateAngelPreviewControl>[0];
          idempotency?: Record<string, { state: string; expiresAt: number }>;
          angelQuota?: { periods?: Record<string, number> };
        };
        const control = snapshot.control;
        const migrated = this.deps.route.provider === "angel-ai"
          ? migrateAngelPreviewControl(control, this.deps.controlFacts) : null;
        const effective = migrated ?? control;
        diagnostic = {
          environment: context.environment ?? this.deps.environment ?? "preview",
          routeProvider: this.deps.route.provider,
          angelConfigured: this.deps.controlFacts.providers["angel-ai"]?.configured ?? false,
          angelApproved: this.deps.controlFacts.providers["angel-ai"]?.approved ?? false,
          quotaDailyCap: this.deps.angelQuota?.dailyCap ?? 50,
          quotaMonthlyCap: this.deps.angelQuota?.monthlyCap ?? 1000,
          controlVersion: control.version,
          controlApprovalId: control.approvalId,
          controlUpdatedAtUtc: control.updatedAtUtc,
          simulationPrimary: control.models.some((m) => m.provider === "simulation" && m.enabled && m.role === "primary"),
          angelProviderEnabled: control.providers.some((p) => p.provider === "angel-ai" && p.enabled),
          angelModelEnabled: control.models.some((m) => m.provider === "angel-ai" && m.enabled),
          angelModelRole: control.models.find((m) => m.provider === "angel-ai")?.role ?? null,
          angelEnabled: effective.models.some((m) => m.provider === "angel-ai" && m.enabled && m.role === "primary"),
          migrationAppliedInPages: migrated !== null,
          migrationBlockedReason: migrated !== null ? null
            : /^admin-(control|rollback)-v\d+-/.test(control.approvalId)
              ? "explicit-admin-decision"
              : control.models.some((m) => m.provider === "angel-ai" && m.enabled && m.role === "primary")
                ? "already-angel-primary"
                : "stored-control-not-angel-primary",
          compatibilityQuotaCounted: Object.entries(snapshot.idempotency ?? {})
            .filter(([k, v]) => k.includes("tri-angel-quota:") &&
              v.state !== "completed" && v.expiresAt > Date.now()).length,
          angelQuotaPeriods: snapshot.angelQuota?.periods ?? {},
        };
      } catch { diagnostic = null; }
    }
    return {
      ok: true, status: 200,
      body: {
        ok: true, authenticated: true,
        historyPartition: sha256Hex(`tri-history-v2\n${principal.userId}`).slice(0, 32),
        provider: this.deps.route.provider,
        environment: context.environment ?? this.deps.environment ?? "preview",
        diagnostic,
      },
    };
  }

  async handleChat(
    hostname: string,
    headers: Headers,
    req: IntegratedChatRequest,
    signal?: AbortSignal,
    context: GatewayContext = {},
  ): Promise<IntegratedResult> {
    const requestId = crypto.randomUUID();
    const action = req.action ?? "chat";
    const requestedModel = req.model ?? this.deps.route.model;
    const authority = this.deps.authority;
    let principal: AccessPrincipal | null = null;
    let auditModel = this.deps.route.model;
    let routing: TriRoutingDecision | undefined;

    const audit = async (
      decision: string,
      reason: string,
      userId = principal?.userId ?? "anonymous",
    ) => {
      await authority.appendAudit({
        requestId, userId, action, model: auditModel, decision, reason,
      });
      await this.writeCheckpoint();
    };
    if (!this.deps.checkpointSecret || !this.deps.checkpointStore) {
      return {
        status: 503, requestId,
        body: { ok: false, status: "DENIED", reason: "audit-checkpoint-required", requestId },
      };
    }
    try {
      await recoverAuditCheckpoint(
        authority,
        this.deps.checkpointStore,
        this.deps.checkpointSecret,
        { allowSecretRotation: this.deps.checkpointSecretRotationApproved === true },
      );
    } catch (err) {
      const reason = err instanceof Error &&
          err.message === "audit-checkpoint-invalid"
        ? "audit-checkpoint-invalid"
        : "audit-checkpoint-unavailable";
      return {
        status: 503, requestId,
        body: { ok: false, status: "DENIED", reason, requestId },
      };
    }
    const deny = async (
      status: number,
      reason: string,
    ): Promise<IntegratedResult> => {
      this.step("audit");
      await audit("deny", "integrated-chat-denied").catch(() => undefined);
      return {
        status, requestId,
        body: { ok: false, status: "DENIED", reason, requestId },
      };
    };

    // Environment boundary first: production stays UI ONLY.
    const guard = environmentGuard(hostname, context);
    if (!guard.ok) return deny(503, guard.reason);

    // 1. Real Authentication: Cloudflare Access JWT only.
    this.step("auth");
    try {
      principal = this.deps.authenticateOverride
        ? await this.deps.authenticateOverride(headers)
        : await verifyAccessWithJwks(
            headers,
            this.deps.accessConfig,
            this.deps.jwksCache ?? { current: null },
            this.deps.jwksFetch,
          );
    } catch {
      principal = null;
    }
    if (!principal) return deny(401, "unauthenticated");
    const expectedHistoryPartition =
      sha256Hex(`tri-history-v2\n${principal.userId}`).slice(0, 32);
    const requiresHistoryPartition =
      this.deps.route.provider === "angel-ai" ||
      this.deps.controlFacts?.providers?.["angel-ai"]?.approved === true;
    if (requiresHistoryPartition &&
        req.historyPartition !== expectedHistoryPartition) {
      return deny(409, "history-partition-mismatch");
    }

    if (!req.message || req.message.length > 4000) {
      return deny(400, "message-empty-or-too-long");
    }
    if ((req.context ?? "").length > 4000) {
      return deny(400, "context-too-long");
    }
    if (!req.idempotencyKey || req.idempotencyKey.length < 8) {
      return deny(400, "idempotency-key-required");
    }

    // 2. Policy Engine, independent of the LLM. The legacy policy
    // allowlist is Mock-only, so evaluate action/injection here and
    // route/provider allowlists below.
    this.step("policy");
    const policyProbe = evaluatePolicy({
      action, message: req.message, model: "mock",
    });
    if (policyProbe.decision !== "ALLOW") {
      return deny(403, policyProbe.reason);
    }

    // 3. Durable Idempotency before routing or spending.
    this.step("idempotency");
    const digest = sha256Hex(
      `${principal.userId}\n${action}\n${requestedModel}\n${req.context ?? ""}\n${req.message}`,
    );
    let claim: Awaited<ReturnType<DurableAuthority["claimIdempotency"]>>;
    try {
      claim = await authority.claimIdempotency(
        principal.userId,
        req.idempotencyKey,
        digest,
        requestId,
        this.deps.idempotencyTtlMs ?? 10 * 60_000,
      );
    } catch {
      return deny(503, "fail-closed-durable-state-unreadable");
    }
    if (!claim.ok) return deny(409, "idempotency-key-conflict");
    if (claim.replay) {
      return {
        status: 200,
        requestId: claim.requestId,
        body: {
          ok: true, status: "IDEMPOTENT_REPLAY",
          requestId: claim.requestId, state: claim.state,
        },
        getState: () => this.states.get(claim.requestId),
      };
    }

    const failAfterClaim = async (
      status: number,
      reason: string,
    ): Promise<IntegratedResult> => {
      await authority
        .setIdempotencyState(principal!.userId, req.idempotencyKey, "completed")
        .catch(() => undefined);
      const denied = await deny(status, reason);
      return routing ? { ...denied, routing } : denied;
    };

    // 4. Model Router: one approved route, no fallback.
    this.step("router");
    let route: IntegratedRoute;
    let controlVersion: number | undefined;
    let budgetVersion: number | undefined;
    let budgetApprovalId: string | undefined;
    let approvalId: string | undefined;
    let approvalExpiresAtUtc: string | undefined;
    let providerAdapter = this.deps.provider;
    let fallbackRoute: IntegratedRoute | null = null;
    const identityResponse = deterministicTriIdentityResponse(req.message);
    if (identityResponse !== null) {
      // TRI identity is an internal deterministic response, not an
      // external provider call. It must not depend on Admin provider
      // toggles, ANGEL key/capability facts, or ANGEL quota. Auth,
      // history partition, policy, idempotency above and Emergency
      // Stop, concurrency, reserve, audit and settlement below all
      // still apply. The keyless adapter returns identity before any
      // network access; responseSource remains "tri-identity".
      route = { provider: "angel-ai", model: "angel-ai", priceModel: "mock" };
      routing = identityTriRoute();
      providerAdapter = createAngelAiProvider();
    } else if (this.deps.controlFacts) {
      let control;
      try {
        control = await authority.getControl(this.deps.controlFacts);
      } catch {
        return failAfterClaim(503, "fail-closed-control-unreadable");
      }
      // The Durable state Worker is deployed separately from Pages and
      // may predate the ANGEL migration in getControl. Apply the same
      // Tri-approved migration here in Pages so a legacy Simulation-only
      // stored control cannot block the approved Preview route. An
      // explicit Admin disable is never overridden (see admin-control).
      const effectiveControl =
        this.deps.route.provider === "angel-ai" &&
        ["preview", "production"].includes(this.deps.environment ?? context.environment ?? "")
          ? migrateAngelPreviewControl(control, this.deps.controlFacts) ?? control
          : control;
      const manual = requestedModel === "auto" ? null : manualTriRoute(requestedModel);
      controlVersion = effectiveControl.version;
      const packageActive = isProviderPackageRoutingControl(effectiveControl);
      routing = requestedModel === "auto" && packageActive
        ? classifyTriRoute(req.message, req.context ?? "", req.previousRoute)
        : manual ?? undefined;
      const selectedModel = routing?.model ?? requestedModel;
      const selected = selectRoute(effectiveControl, selectedModel);
      if (!selected) return failAfterClaim(403, "model-not-enabled-or-approved");
      if (!routing) {
        routing = {
          mode: requestedModel === "auto" ? "auto" : "manual",
          provider: selected.provider as TriRoutingDecision["provider"],
          model: selected.model,
          label: selected.labelVi,
          reasonCode: requestedModel === "auto" ? "auto-primary" : "manual-exact-model",
          reasonVi: requestedModel === "auto"
            ? "Tự động dùng nguồn chính đang được Admin phê duyệt."
            : "Nguồn đã được chọn thủ công theo model chính xác.",
        };
      }
      route = {
        provider: selected.provider,
        model: selected.model,
        priceModel: selected.priceModel,
      };
      // Fallback is hard-locked in pilot: selectFallback always null.
      fallbackRoute = null;
      void selectFallback;
      providerAdapter =
        this.deps.providers?.[`${route.provider}/${route.model}`] ??
        this.deps.provider;
    } else {
      const routed = routeIntegratedModel(requestedModel, this.deps.route);
      if (!routed) return failAfterClaim(403, "model-not-in-allowlist");
      route = routed;
    }
    auditModel = route.model;
    if (providerAdapter.name !== route.provider ||
        providerAdapter.model !== route.model) {
      return failAfterClaim(503, "provider-route-mismatch");
    }
    if (route.provider !== "simulation" && route.provider !== "angel-ai") {
      // Durable State is the spending authority. Environment budget
      // values are only deployment declarations; a real route needs
      // approval bound to the exact Durable caps, budget version and
      // budget approval currently in force.
      let snapshot;
      try {
        snapshot = await authority.snapshot();
      } catch {
        return failAfterClaim(503, "fail-closed-durable-state-unreadable");
      }
      const paidRoute = PROVIDER_PACKAGE.routes.some((candidate) =>
        candidate.provider === route.provider && candidate.model === route.model);
      const approval = paidRoute
        ? this.deps.systemInstructionsApprovals?.[`${route.provider}/${route.model}`]
        : this.deps.systemInstructionsApproval;
      budgetVersion = snapshot.budgetVersion;
      budgetApprovalId = snapshot.budgetApprovalId;
      approvalId = approval?.approvalId;
      approvalExpiresAtUtc = approval?.expiresAtUtc;
      if (!verifySystemInstructionsApproval(
        approval,
        {
          environment: this.deps.environment ?? context.environment ?? "",
          provider: route.provider,
          model: route.model,
          dailyCapUsd: paidRoute ? PROVIDER_PACKAGE.dailyCapUsd : snapshot.dailyCapUsd,
          monthlyCapUsd: paidRoute ? PROVIDER_PACKAGE.monthlyCapUsd : snapshot.monthlyCapUsd,
          budgetVersion: snapshot.budgetVersion,
          budgetApprovalId: snapshot.budgetApprovalId,
        },
      )) {
        return failAfterClaim(503, "budget-approval-durable-mismatch");
      }
    }

    const maxInputTokens = this.deps.maxInputTokens ?? PILOT_MAX_INPUT_TOKENS;
    const requestedMaxOutput = req.maxOutputTokens;
    const maxOutputTokens = requestedMaxOutput === undefined
      ? this.deps.maxOutputTokens ?? PILOT_MAX_OUTPUT_TOKENS
      : Math.min(requestedMaxOutput, this.deps.maxOutputTokens ?? PILOT_MAX_OUTPUT_TOKENS);
    if (!validTokenLimit(maxInputTokens, PILOT_MAX_INPUT_TOKENS) ||
        !validTokenLimit(maxOutputTokens, PILOT_MAX_OUTPUT_TOKENS)) {
      return failAfterClaim(503, "token-limit-invalid");
    }
    const systemInstructions = canonicalInstructions();
    const estimatedInput = identityResponse !== null
      ? Math.max(1, estimateTokensConservative(req.message))
      : estimateProviderInputTokens({
          systemInstructions,
          context: req.context ?? "",
          userMessage: req.message,
        });
    if (estimatedInput > maxInputTokens) {
      return failAfterClaim(413, "input-token-limit-exceeded");
    }
    // Reserve the full approved pilot maximum, not a tokenizer estimate.
    const estimateUsd = maxReservedCostUsd(
      route.priceModel, maxInputTokens, maxOutputTokens,
    );
    if (!Number.isFinite(estimateUsd) || estimateUsd < 0) {
      return failAfterClaim(503, "price-not-verified");
    }

    // Global concurrency + Emergency Stop authority before reserve.
    let executionClaimed = false;
    try {
      const emergency = await authority.emergency();
      if (emergency.stopped || emergency.state !== "RUNNING") {
        return failAfterClaim(503, "emergency-stop");
      }
      executionClaimed = await authority.claimExecution(requestId);
    } catch {
      return failAfterClaim(503, "fail-closed-durable-state-unreadable");
    }
    if (!executionClaimed) {
      return failAfterClaim(429, "concurrency-limit-1");
    }

    // 5. Durable Cost Governor reserve (atomic authority).
    this.step("reserve");
    let reservation: unknown = null;
    try {
      reservation = await authority.reserve(
        requestId, principal.userId, estimateUsd, undefined,
        route.provider, route.model,
        {
          controlVersion,
          budgetVersion,
          budgetApprovalId,
          approvalId,
          approvalExpiresAtUtc,
          environment: this.deps.environment ?? context.environment,
        },
      );
    } catch {
      await authority.releaseExecution(requestId).catch(() => undefined);
      return failAfterClaim(503, "fail-closed-durable-state-unreadable");
    }
    if (!reservation) {
      await authority.releaseExecution(requestId).catch(() => undefined);
      return failAfterClaim(402, "budget-exceeded");
    }
    this.states.set(requestId, {
      request: "RESERVED", settlement: "PENDING_RECONCILIATION",
    });
    const deterministicIdentity = identityResponse !== null;
    let angelQuotaReserved = false;
    const markQuota = async (
      next: "upstream-started" | "consumed" | "uncertain" | "released-before-upstream",
    ): Promise<boolean> =>
      authority.markAngelQuota(requestId, next).catch(() => false);
    if (route.provider === "angel-ai" && !deterministicIdentity) {
      const caps = this.deps.angelQuota ?? { dailyCap: 50, monthlyCap: 1000 };
      // Single quota authority only: the synced Durable Worker.
      // Any reserve error (old Worker, unknown route, network, auth)
      // fails closed. No compatibility/second ledger may authorize
      // upstream; Worker sync is a separate Tri-approved operation.
      if (!Number.isInteger(caps.dailyCap) || caps.dailyCap < 1 || caps.dailyCap > 50 ||
          !Number.isInteger(caps.monthlyCap) || caps.monthlyCap < caps.dailyCap ||
          caps.monthlyCap > 1000) {
        await authority.release(requestId).catch(() => undefined);
        await authority.releaseExecution(requestId).catch(() => undefined);
        return failAfterClaim(503, "angel-ai-quota-cap-not-approved");
      }
      // Reconcile any pre-P0 compatibility-ledger usage before
      // reopening: counted compat slots for current day/month block
      // upstream until seeded into the single Durable ledger.
      try {
        const snap = await authority.snapshot() as unknown as {
          idempotency?: Record<string, { state: string; expiresAt: number }>;
        };
        const iso = new Date().toISOString();
        const counted = Object.entries(snap.idempotency ?? {}).filter(([k, v]) =>
          (k.includes(`tri-angel-quota:d:${iso.slice(0, 10)}:`) ||
           k.includes(`tri-angel-quota:m:${iso.slice(0, 7)}:`)) &&
          v.state !== "completed" && v.expiresAt > Date.now()).length;
        if (counted > 0) {
          await authority.release(requestId).catch(() => undefined);
          await authority.releaseExecution(requestId).catch(() => undefined);
          return failAfterClaim(503, "compatibility-usage-unreconciled");
        }
      } catch {
        await authority.release(requestId).catch(() => undefined);
        await authority.releaseExecution(requestId).catch(() => undefined);
        return failAfterClaim(503, "angel-ai-quota-authority-unavailable");
      }
      let quota: unknown = null;
      try {
        quota = await authority.reserveAngelQuota({
          id: requestId, userId: principal.userId,
          dailyCap: caps.dailyCap, monthlyCap: caps.monthlyCap,
          provider: "angel-ai",
          environment: this.deps.environment ?? context.environment ?? "preview",
          scope: "chat",
        });
      } catch {
        await authority.release(requestId).catch(() => undefined);
        await authority.releaseExecution(requestId).catch(() => undefined);
        return failAfterClaim(503, "angel-ai-quota-authority-unavailable");
      }
      if (!quota) {
        await authority.release(requestId).catch(() => undefined);
        await authority.releaseExecution(requestId).catch(() => undefined);
        return failAfterClaim(429, "angel-ai-quota-exceeded");
      }
      angelQuotaReserved = true;
    }
    const userId = principal.userId;
    const paidByokRoute = route.provider === "google-gemini" ||
      route.provider === "openai" || route.provider === "meta-model-api";
    const timeoutMs = Math.min(
      Math.max(this.deps.timeoutMs ?? (paidByokRoute ? 90_000 : 30_000), 1),
      120_000,
    );
    const cleanupTimeoutMs = Math.min(
      Math.max(this.deps.cleanupTimeoutMs ?? 5_000, 1), 30_000,
    );
    const internal = new AbortController();
    if (signal) {
      if (signal.aborted) internal.abort();
      else signal.addEventListener("abort", () => internal.abort(), { once: true });
    }
    let started = false;
    let slotHeld = true;
    let cleanupPending = false;
    const releaseSlot = () => {
      if (slotHeld && !cleanupPending) {
        slotHeld = false;
        void authority.releaseExecution(requestId).catch(() => undefined);
      }
    };
    const setState = async (
      request: RequestStatus["request"],
      settlement: RequestStatus["settlement"],
    ) => {
      this.states.set(requestId, { request, settlement });
      await authority.setIdempotencyState(
        userId,
        req.idempotencyKey,
        settlement === "PENDING_RECONCILIATION"
          ? "pending-reconciliation"
          : "completed",
      ).catch(() => undefined);
    };
    const finishAudit = async (decision: string, reason: string) => {
      this.step("audit");
      await authority.appendAudit({
        requestId, userId, action, model: route.model, decision, reason,
      });
      await this.writeCheckpoint();
    };

    const cancel = () => {
      internal.abort();
      if (!started) {
        void (async () => {
          if (angelQuotaReserved) await markQuota("released-before-upstream");
          await authority.release(requestId).catch(() => undefined);
          await setState("CANCELLED", "SETTLED");
          await finishAudit("cancelled", "integrated-chat-cancelled");
          releaseSlot();
        })();
      }
    };

    const deps = this.deps;
    const self = this;
    async function* run(): AsyncGenerator<string> {
      started = true;
      let usage: ProviderUsage | undefined;
      let quotaOutcome: "consumed" | "uncertain" | null = null;
      try {
        // 6. Emergency Stop + auth scope recheck at provider point.
        self.step("emergency-recheck");
        const emergency = await authority.emergency();
        if (emergency.stopped || emergency.state !== "RUNNING") {
          if (angelQuotaReserved) await markQuota("released-before-upstream");
          await authority.release(requestId);
          await setState("FAILED", "SETTLED");
          await finishAudit("deny", "integrated-chat-denied");
          throw new Error("emergency-stop-before-provider");
        }
        if (internal.signal.aborted) {
          if (angelQuotaReserved) await markQuota("released-before-upstream");
          await authority.release(requestId);
          await setState("CANCELLED", "SETTLED");
          await finishAudit("cancelled", "integrated-chat-cancelled");
          return;
        }
        await setState("RUNNING", "PENDING_RECONCILIATION");
        // Audit + checkpoint must succeed before provider execution.
        await finishAudit("allow", "integrated-chat-started");

        // 7. Provider Adapter with server-side System Instructions.
        self.step("provider");
        const primaryAdapter = providerAdapter;
        const fallbackAdapter = fallbackRoute
          ? deps.providers?.[`${fallbackRoute.provider}/${fallbackRoute.model}`]
          : undefined;
        const routingAdapter: IntegratedProviderAdapter = {
          name: route.provider,
          model: route.model,
          async *streamEvents(request) {
            let emitted = false;
            try {
              for await (const event of primaryAdapter.streamEvents(request)) {
                if (event.type === "delta") emitted = true;
                yield event;
              }
            } catch (err) {
              if (emitted || !fallbackRoute || !fallbackAdapter ||
                  request.signal?.aborted) throw err;
              // Fallback only when admin enabled it, before any delta,
              // never on auth/budget/policy denial (those never reach
              // the provider). One fallback attempt maximum.
              yield* fallbackAdapter.streamEvents({
                ...request,
                provider: fallbackRoute.provider,
                model: fallbackRoute.model,
              });
            }
          },
        };
        let startAuthorization: { authorized: boolean; reason: string };
        try {
          startAuthorization = await authority.authorizeProviderStart({
            requestId,
            userId,
            provider: route.provider,
            model: route.model,
            estimateUsd,
            controlVersion,
            budgetVersion,
            budgetApprovalId,
            approvalId,
            approvalExpiresAtUtc,
            environment: deps.environment ?? context.environment,
            facts: deps.controlFacts,
            deterministicIdentity,
            requireAdminControl: Boolean(deps.controlFacts),
          });
        } catch {
          // A transport failure is not an explicit denial: Durable
          // State may already have consumed HELD -> UPSTREAM_AUTHORIZED
          // and only the response was lost. Read authoritative state;
          // never dispatch, release or report SETTLED on a guess.
          let reservationState: string | undefined;
          try {
            const snapshot = await authority.snapshot() as unknown as {
              reservations?: Record<string, { state?: string }>;
            };
            reservationState = snapshot.reservations?.[requestId]?.state;
          } catch { reservationState = undefined; }
          if (reservationState !== "held") {
            if (reservationState === "upstream-authorized") {
              await authority.markUncertain(requestId, "uncertain-dispatch")
                .catch(() => undefined);
            }
            quotaOutcome = "uncertain";
            await setState("FAILED", "PENDING_RECONCILIATION");
            await finishAudit("error", "provider-start-authorization-unknown")
              .catch(() => undefined);
            throw new Error("provider-start-authorization-unknown");
          }
          // Authoritative HELD proves authorization did not commit.
          startAuthorization = {
            authorized: false, reason: "durable-state-unreadable",
          };
        }
        if (!startAuthorization.authorized) {
          const released = await authority.release(requestId)
            .catch(() => false);
          if (!released) {
            await authority.markUncertain(requestId, "uncertain-dispatch")
              .catch(() => undefined);
            quotaOutcome = "uncertain";
            await setState("FAILED", "PENDING_RECONCILIATION");
            await finishAudit("error", "provider-start-authorization-unknown")
              .catch(() => undefined);
            throw new Error("provider-start-authorization-unknown");
          }
          if (angelQuotaReserved) await markQuota("released-before-upstream");
          await setState("FAILED", "SETTLED");
          await finishAudit("deny", "integrated-chat-denied");
          throw new Error("provider-start-not-authorized");
        }
        // ANGEL quota reserved -> upstream-started was transitioned
        // atomically inside authorizeProviderStart. No second Durable
        // mutation may authorize or revalidate upstream dispatch.
        if (internal.signal.aborted) {
          await authority.markUncertain(requestId, "uncertain-dispatch").catch(() => undefined);
          quotaOutcome = "uncertain";
          await setState("CANCELLED", "PENDING_RECONCILIATION");
          await finishAudit("cancelled", "integrated-chat-cancelled");
          return;
        }
        const iterator = routingAdapter.streamEvents({
          requestId,
          provider: route.provider,
          model: route.model,
          systemInstructions,
          systemInstructionsVersion: SYSTEM_INSTRUCTIONS_VERSION,
          systemInstructionsSha256: SYSTEM_INSTRUCTIONS_SHA256,
          userMessage: req.message,
          context: req.context ?? "",
          maxInputTokens,
          maxOutputTokens,
          signal: internal.signal,
        })[Symbol.asyncIterator]();
        self.providerCalls += 1;

        const cleanupIterator = async () => {
          internal.abort();
          const returning = iterator.return?.(undefined as never);
          if (!returning) return;
          let timedOut = false;
          await Promise.race([
            returning,
            new Promise<void>((resolve) =>
              setTimeout(() => { timedOut = true; resolve(); }, cleanupTimeoutMs),
            ),
          ]).catch(() => undefined);
          if (timedOut) {
            cleanupPending = true;
            void returning.catch(() => undefined).finally(() => {
              cleanupPending = false;
              releaseSlot();
            });
          }
        };

        const deadline = Date.now() + timeoutMs;
        for (;;) {
          const stop = await authority.emergency().catch(() => null);
          if (!stop || stop.stopped || stop.state !== "RUNNING" || internal.signal.aborted) {
            await cleanupIterator();
            await authority.markUncertain(requestId).catch(() => undefined);
            await setState("CANCELLED", "PENDING_RECONCILIATION");
            await finishAudit("cancelled", "integrated-chat-cancelled");
            return;
          }
          const remaining = deadline - Date.now();
          if (remaining <= 0) {
            await cleanupIterator();
            await authority.markUncertain(requestId).catch(() => undefined);
            self.failureReasons.set(requestId, "provider-timeout");
            await setState("FAILED", "PENDING_RECONCILIATION");
            await finishAudit("error", "integrated-chat-failed");
            throw new Error("provider-timeout");
          }
          let timer: ReturnType<typeof setTimeout> | undefined;
          const next = await Promise.race([
            iterator.next(),
            new Promise<never>((_, reject) => {
              timer = setTimeout(
                () => reject(new Error("provider-timeout")), remaining,
              );
            }),
            new Promise<never>((_, reject) => {
              internal.signal.addEventListener(
                "abort", () => reject(new Error("aborted")), { once: true },
              );
            }),
          ]).finally(() => clearTimeout(timer)).catch(async (err: Error) => {
            await cleanupIterator();
            await authority.markUncertain(requestId).catch(() => undefined);
            if (err.message === "aborted") {
              await setState("CANCELLED", "PENDING_RECONCILIATION");
              await finishAudit("cancelled", "integrated-chat-cancelled");
              return null;
            }
            self.failureReasons.set(requestId, safeFailureReason(err));
            await setState("FAILED", "PENDING_RECONCILIATION");
            await finishAudit("error", "integrated-chat-failed");
            throw err;
          });
          if (next === null) return;
          if (next.done) break;
          const event = next.value;
          if (event.type === "usage") {
            usage = event.usage;
            continue;
          }
          // Recheck stop after chunk, before emitting it.
          const stopAfter = await authority.emergency().catch(() => null);
          if (!stopAfter || stopAfter.stopped || stopAfter.state !== "RUNNING" || internal.signal.aborted) {
            await cleanupIterator();
            await authority.markUncertain(requestId).catch(() => undefined);
            await setState("CANCELLED", "PENDING_RECONCILIATION");
            await finishAudit("cancelled", "integrated-chat-cancelled");
            return;
          }
          self.step("sse-delta");
          yield event.text;
        }

        if (internal.signal.aborted) {
          await authority.markUncertain(requestId).catch(() => undefined);
          await setState("CANCELLED", "PENDING_RECONCILIATION");
          await finishAudit("cancelled", "integrated-chat-cancelled");
          return;
        }

        // 8. Usage Settlement. Missing/invalid usage never settles 0.
        self.step("settlement");
        if (!validUsage(usage) || usage.settlement !== "SETTLED" ||
            usage.reconciliationReason !== undefined ||
            (usage.unclassifiedBillableTokens ?? 0) > 0) {
          if (usage) self.usages.set(requestId, usage);
          await authority.markUncertain(requestId,
            usage?.reconciliationReason === "unpriced-billable" ||
            (usage?.unclassifiedBillableTokens ?? 0) > 0
              ? "unpriced-billable" : "uncertain-dispatch").catch(() => undefined);
          quotaOutcome = "consumed"; await setState("COMPLETED", "PENDING_RECONCILIATION");
          await finishAudit("allow", "integrated-chat-completed");
          return;
        }
        self.usages.set(requestId, usage);
        const actualUsd = estimateUsageCostUsd(route.priceModel, usage);
        if (!Number.isFinite(actualUsd) || actualUsd < 0 ||
            actualUsd > estimateUsd) {
          await authority.markUncertain(requestId,
            Number.isFinite(actualUsd) && actualUsd > estimateUsd
              ? "reservation-overrun" : "unpriced-billable").catch(() => undefined);
          quotaOutcome = "consumed"; await setState("COMPLETED", "PENDING_RECONCILIATION");
          await finishAudit("allow", "integrated-chat-completed");
          return;
        }
        const settled = await authority.settle(requestId, actualUsd);
        if (!settled) {
          await authority.markUncertain(requestId).catch(() => undefined);
          quotaOutcome = "consumed"; await setState("COMPLETED", "PENDING_RECONCILIATION");
          await finishAudit("allow", "integrated-chat-completed");
          return;
        }
        quotaOutcome = "consumed"; await setState("COMPLETED", "SETTLED");
        await finishAudit("allow", "integrated-chat-completed");
      } catch (err) {
        if (self.states.get(requestId)?.request === "RUNNING") {
          self.failureReasons.set(requestId, safeFailureReason(err));
          await authority.markUncertain(requestId).catch(() => undefined);
          await setState("FAILED", "PENDING_RECONCILIATION");
          await finishAudit("error", "integrated-chat-failed");
        }
        throw err;
      } finally {
        if (angelQuotaReserved) {
          await markQuota(quotaOutcome ?? "uncertain");
        }
        releaseSlot();
      }
    }

    return {
      status: 200,
      requestId,
      historyPartition: sha256Hex(`tri-history-v2\n${principal.userId}`).slice(0, 32),
      stream: run(),
      getState: () => this.states.get(requestId),
      getUsage: () => this.usages.get(requestId),
      getFailureReason: () => this.failureReasons.get(requestId),
      cancel,
      routing,
    };
  }

  private async writeCheckpoint() {
    const secret = this.deps.checkpointSecret;
    const store = this.deps.checkpointStore;
    if (!secret || !store) throw new Error("audit-checkpoint-required");
    await writeAuditCheckpoint(this.deps.authority, store, secret);
  }

  // Admin Emergency Stop: operator principal required, durable state.
  // STOP is safety-first: once the durable stop is set, audit or
  // checkpoint failure is reported as pending recovery but never
  // reopens execution. RESUME is fail closed: checkpoint recovery,
  // explicit confirmation, a bound one-time approval, audit append
  // and checkpoint write must all succeed; any later failure re-stops.
  async adminEmergencyStop(
    principal: AccessPrincipal | null,
    stopped: boolean,
    reason = "operator-stop",
    resumeApproval?: { approvalId: string; environment: string; confirmResume: boolean },
  ): Promise<{
    ok: boolean; reason: string;
    emergency?: EmergencyStatus;
    auditCheckpoint?: "recorded" | "pending-recovery";
  }> {
    if (!principal || principal.role !== "tri-operator") {
      return { ok: false, reason: "admin-auth-denied" };
    }
    if (typeof stopped !== "boolean") return { ok: false, reason: "stopped-boolean-required" };
    const record = async () => {
      await this.deps.authority.appendAudit({
        requestId: crypto.randomUUID(),
        userId: principal.userId,
        action: "emergency-stop",
        model: this.deps.route.model,
        decision: stopped ? "deny" : "allow",
        reason: "emergency-stop",
      });
      await this.writeCheckpoint();
    };
    if (stopped) {
      let emergency;
      try {
        emergency = await this.deps.authority.setEmergencyStop(true, reason);
      } catch {
        return { ok: false, reason: "emergency-stop-unavailable" };
      }
      try {
        await record();
        return { ok: true, reason: "stopped", emergency, auditCheckpoint: "recorded" };
      } catch {
        return {
          ok: true, reason: "stopped-audit-pending-recovery",
          emergency, auditCheckpoint: "pending-recovery",
        };
      }
    }
    if (!this.deps.checkpointSecret || !this.deps.checkpointStore) {
      return { ok: false, reason: "audit-checkpoint-required" };
    }
    if (!resumeApproval?.confirmResume || !resumeApproval.approvalId) {
      return { ok: false, reason: "resume-confirmation-required" };
    }
    try {
      await recoverAuditCheckpoint(
        this.deps.authority,
        this.deps.checkpointStore,
        this.deps.checkpointSecret,
        { allowSecretRotation: this.deps.checkpointSecretRotationApproved === true },
      );
    } catch {
      return { ok: false, reason: "audit-checkpoint-unavailable" };
    }
    // Atomically consume approval and enter RESUMING. stopped remains
    // true in RESUMING, so no provider call can slip in while audit
    // append + checkpoint write are still in flight.
    const resuming = await this.deps.authority.beginEmergencyResume({
      approvalId: resumeApproval.approvalId, subject: principal.userId,
      email: principal.email, environment: resumeApproval.environment,
      reason,
    }).catch(() => null);
    if (!resuming || resuming.state !== "RESUMING" || !resuming.stopped ||
        !resuming.resumeTransactionId || !Number.isInteger(resuming.resumeGeneration)) {
      return { ok: false, reason: "resume-approval-invalid" };
    }
    try {
      await record();
      const emergency = await this.deps.authority.completeEmergencyResume(resuming.resumeTransactionId, resuming.resumeGeneration);
      if (!emergency || emergency.state !== "RUNNING" || emergency.stopped) {
        throw new Error("resume-complete-failed");
      }
      return { ok: true, reason: "resumed", emergency, auditCheckpoint: "recorded" };
    } catch {
      // Fail closed from RESUMING back to STOPPED; execution was
      // locked for the entire audit/checkpoint window.
      const emergency = await this.deps.authority
        .abortEmergencyResume(resuming.resumeTransactionId, resuming.resumeGeneration, "operator-stop")
        .catch(() => undefined);
      return {
        ok: false, reason: "resume-audit-checkpoint-failed",
        emergency, auditCheckpoint: "pending-recovery",
      };
    }
  }
}
