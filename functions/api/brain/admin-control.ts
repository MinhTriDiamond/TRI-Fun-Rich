// Admin Control Panel API - Layer 2A Integration, flexible hybrid.
// Private Preview only, Cloudflare Access operator only. Toggles never
// grant keys, budget, or real-call permission: server capability facts
// gate every real provider/model. Changes are versioned, approved by
// exact config checksum, audited, checkpointed, and rollback-capable.
// STOP locks execution even if audit/checkpoint is unavailable;
// RESUME and every other mutation fail closed without checkpoint.

import { environmentGuard } from "../../../src/brain/gateway";
import {
  DurableStateClient,
  brainControlConfigSha256,
  verifyAccessWithJwks,
  type DurableObjectStub,
} from "../../../src/brain/layer2a";
import {
  IntegratedTriGateway,
  recoverAuditCheckpoint,
  writeAuditCheckpoint,
  type CheckpointStore,
} from "../../../src/brain/integration";
import { createSimulationProvider } from "../../../src/brain/provider";
import {
  angelQuotaCapsFromEnv,
  capabilityFactsFromEnv,
  layer2bApprovalValid,
  layer2bEnvReadiness,
  providerPackageApprovalValid,
  providerPackageEnvReadiness,
  type ChatEnv,
} from "../chat";

export async function onRequest(context: {
  request: Request;
  env?: ChatEnv;
}): Promise<Response> {
  const { request } = context;
  const env = context.env ?? {};
  const guard = environmentGuard(new URL(request.url).hostname, {
    environment: env.TRI_BRAIN_ENVIRONMENT,
    deployment: env.TRI_BRAIN_DEPLOYMENT,
  });
  if (!guard.ok || !env.TRI_BRAIN_STATE ||
      !env.TRI_BRAIN_INTERNAL_TOKEN ||
      !env.TRI_ACCESS_TEAM_DOMAIN || !env.TRI_ACCESS_AUDIENCE ||
      !env.TRI_ACCESS_ALLOWED_EMAILS) {
    return Response.json(
      { ok: false, reason: "integrated-gateway-not-configured" },
      { status: 503 },
    );
  }
  const principal = await verifyAccessWithJwks(
    request.headers,
    {
      teamDomain: env.TRI_ACCESS_TEAM_DOMAIN,
      audience: env.TRI_ACCESS_AUDIENCE,
      allowedEmails: env.TRI_ACCESS_ALLOWED_EMAILS.split(",")
        .map((e) => e.trim().toLowerCase()).filter(Boolean),
    },
    { current: null },
  );
  if (!principal || principal.role !== "tri-operator") {
    return Response.json({ ok: false, reason: "admin-auth-denied" }, { status: 401 });
  }
  const stub: DurableObjectStub = env.TRI_BRAIN_STATE.get(
    env.TRI_BRAIN_STATE.idFromName("tri-brain-pilot-authority"),
  );
  const authority = new DurableStateClient(stub, env.TRI_BRAIN_INTERNAL_TOKEN);
  const [layer2bStatus, providerStatus] = await Promise.all([
    authority.layer2bStatus().catch(() => null),
    authority.providerPackageStatus().catch(() => null),
  ]);
  const facts = capabilityFactsFromEnv(env, layer2bStatus, providerStatus);
  const checkpointStore: CheckpointStore | undefined =
    env.TRI_BRAIN_CHECKPOINT ? {
      async get() {
        const cpStub = env.TRI_BRAIN_CHECKPOINT!.get(
          env.TRI_BRAIN_CHECKPOINT!.idFromName("tri-brain-audit-checkpoint"),
        );
        const response = await cpStub.fetch(new Request(
          "https://tri-brain-checkpoint/checkpoint-get",
          { headers: { "x-tri-internal-token": env.TRI_BRAIN_INTERNAL_TOKEN! } },
        ));
        const parsed = await response.json().catch(() => null) as any;
        if (!response.ok || !parsed?.ok) {
          throw new Error("checkpoint-store-unavailable");
        }
        return parsed.value;
      },
      async put(checkpoint, options) {
        const cpStub = env.TRI_BRAIN_CHECKPOINT!.get(
          env.TRI_BRAIN_CHECKPOINT!.idFromName("tri-brain-audit-checkpoint"),
        );
        const response = await cpStub.fetch(new Request(
          "https://tri-brain-checkpoint/checkpoint-put",
          { method: "POST", headers: { "content-type": "application/json",
              "x-tri-internal-token": env.TRI_BRAIN_INTERNAL_TOKEN! },
            body: JSON.stringify({
              ...checkpoint,
              rotateSignature: options?.rotateSignature === true,
            }) },
        ));
        if (!response.ok) throw new Error("checkpoint-store-unavailable");
      },
    } : undefined;
  const checkpointRecovery = async () => {
    if (!checkpointStore) {
      return { ok: false, reason: "audit-checkpoint-store-missing" };
    }
    if (!env.TRI_AUDIT_CHECKPOINT_SECRET?.trim()) {
      return { ok: false, reason: "audit-checkpoint-secret-missing" };
    }
    try {
      await recoverAuditCheckpoint(
        authority, checkpointStore, env.TRI_AUDIT_CHECKPOINT_SECRET,
        { allowSecretRotation:
            env.TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED === "true" },
      );
      return { ok: true, reason: "audit-checkpoint-ready" };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      return {
        ok: false,
        reason: /^audit-checkpoint-[a-z-]+$/.test(message)
          ? message : "audit-checkpoint-unavailable",
      };
    }
  };
  const checkpointDiagnostics = async () => {
    const base = {
      secretPresent: Boolean(env.TRI_AUDIT_CHECKPOINT_SECRET?.trim()),
      storeBound: Boolean(checkpointStore),
      rotationApproved:
        env.TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED === "true",
      angelKeyPresent: Boolean(env.TRI_ANGEL_AI_API_KEY?.trim()),
      gatewayTokenPresent: Boolean(env.TRI_AI_GATEWAY_AUTH_TOKEN?.trim()),
    };
    if (!base.storeBound) {
      return { ...base, ready: false, reason: "audit-checkpoint-store-missing" };
    }
    if (!base.secretPresent) {
      return { ...base, ready: false, reason: "audit-checkpoint-secret-missing" };
    }
    try {
      const [existing, current] = await Promise.all([
        checkpointStore!.get(),
        authority.auditCheckpoint(env.TRI_AUDIT_CHECKPOINT_SECRET!),
      ]);
      if (!existing) {
        return {
          ...base,
          ready: current.seq === 0 || base.rotationApproved,
          reason: current.seq === 0
            ? "audit-checkpoint-bootstrap-ready"
            : base.rotationApproved
              ? "audit-checkpoint-missing-recovery-approved"
              : "audit-checkpoint-missing",
          checkpointSeq: null,
          auditSeq: current.seq,
        };
      }
      const prefixValid = existing.seq <= current.seq &&
        await authority.verifyAuditPrefix(
          existing, env.TRI_AUDIT_CHECKPOINT_SECRET!);
      const hashPrefixValid = !prefixValid && existing.seq <= current.seq &&
        await authority.verifyAuditPrefixHash(existing);
      return {
        ...base,
        ready: prefixValid || (hashPrefixValid && base.rotationApproved),
        reason: prefixValid
          ? "audit-checkpoint-ready"
          : hashPrefixValid && base.rotationApproved
            ? "audit-checkpoint-rotation-approved"
            : "audit-checkpoint-invalid",
        checkpointSeq: existing.seq,
        auditSeq: current.seq,
      };
    } catch {
      return { ...base, ready: false, reason: "audit-checkpoint-unavailable" };
    }
  };
  const writeCheckpoint = async () => {
    if (!checkpointStore || !env.TRI_AUDIT_CHECKPOINT_SECRET) {
      throw new Error("audit-checkpoint-required");
    }
    await writeAuditCheckpoint(
      authority, checkpointStore, env.TRI_AUDIT_CHECKPOINT_SECRET,
    );
  };

  if (request.method === "GET") {
    if (!layer2bStatus) {
      return Response.json(
        { ok: false, reason: "durable-state-unavailable" },
        { status: 503 },
      );
    }
    const control = await authority.getControl(facts);
    const angelCaps = angelQuotaCapsFromEnv(env);
    const angelQuota = await authority.angelQuotaStatus(
      angelCaps.dailyCap, angelCaps.monthlyCap,
    ).catch(() => null);
    const readiness = layer2bEnvReadiness(env);
    const activated = layer2bApprovalValid(env, layer2bStatus);
    const packageReadiness = providerPackageEnvReadiness(env);
    const packageActivated = providerPackageApprovalValid(env, providerStatus);
    const checkpoint = await checkpointDiagnostics();
    return Response.json({
      ok: true,
      control,
      emergency: layer2bStatus.emergency,
      budget: layer2bStatus.budget,
      angelAi: {
        provider: env.TRI_BRAIN_PROVIDER ?? "simulation",
        configured: facts.providers["angel-ai"]?.configured ?? false,
        approved: facts.providers["angel-ai"]?.approved ?? false,
        quota: angelQuota,
        quotaStatus: "tri-durable-cap-provider-unverified",
      },
      checkpoint,
      providerPackage: {
        activated: packageActivated,
        ready: packageReadiness.ready && !packageActivated &&
          !layer2bStatus.emergency.stopped &&
          !layer2bStatus.activeRequestId &&
          !layer2bStatus.budget.capBreached,
        blockers: packageReadiness.blockers,
        dailyCapUsd: 0.5,
        monthlyCapUsd: 10,
        totalDailyCapUsd: 1.5,
        totalMonthlyCapUsd: 30,
        routes: [
          { provider: "google-gemini", model: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" },
          { provider: "openai", model: "gpt-6-luna", label: "GPT-6 Luna" },
          { provider: "meta-model-api", model: "muse-ember-1.1", label: "Muse Ember 1.1" },
        ],
        providerBudgets: providerStatus?.providerBudgets ?? {},
      },
      layer2b: {
        activated,
        ready: readiness.ready && !activated &&
          !layer2bStatus.emergency.stopped &&
          !layer2bStatus.activeRequestId &&
          !layer2bStatus.budget.capBreached,
        blockers: readiness.blockers,
        provider: "meta-model-api",
        model: "muse-spark-1.3",
        dailyCapUsd: 0.5,
        monthlyCapUsd: 10,
        systemInstructionsVersion: "tri-system-instructions-v4-2026-12-28",
        systemInstructionsSha256:
          "e90285c09b158396917f15509b96142d5805f29cd0a115f9156d75c1e41601dc",
        approvalExpiresAtUtc:
          layer2bStatus.systemInstructionsApproval?.expiresAtUtc ?? null,
        angelAiKnowledge: "ANGEL_AI_CHAT_PREVIEW_QUOTA_GOVERNED",
      },
    });
  }
  if (request.method !== "POST") {
    return Response.json({ ok: false, reason: "method-not-allowed" }, { status: 405 });
  }
  let body: Record<string, any>;
  try { body = await request.json() as Record<string, any>; }
  catch { return Response.json({ ok: false, reason: "invalid-json" }, { status: 400 }); }
  const environment = env.TRI_BRAIN_ENVIRONMENT ?? "";

  // Emergency STOP/RESUME has its own safety ordering and never needs
  // a config version. STOP succeeds once durable state is locked,
  // even when audit/checkpoint recording is pending recovery.
  if (body.action === "emergency-stop") {
    if (typeof body.stopped !== "boolean") {
      return Response.json({ ok: false, reason: "stopped-boolean-required" }, { status: 400 });
    }
    const gateway = new IntegratedTriGateway({
      authority,
      provider: createSimulationProvider(),
      route: { provider: "simulation", model: "simulation", priceModel: "mock" },
      checkpointSecret: env.TRI_AUDIT_CHECKPOINT_SECRET,
      checkpointStore,
      checkpointSecretRotationApproved:
        env.TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED === "true",
    });
    const result = await gateway.adminEmergencyStop(
      principal,
      body.stopped,
      "operator-stop",
      {
        approvalId: String(body.approvalId ?? ""),
        environment,
        confirmResume: body.confirmResume === true,
      },
    );
    return Response.json(result, { status: result.ok ? 200 : 403 });
  }

  const checkpoint = await checkpointRecovery();
  if (!checkpoint.ok) {
    return Response.json(
      { ok: false, reason: checkpoint.reason },
      { status: 503 },
    );
  }

  // One-touch Layer 2B: the authenticated operator confirms the
  // exact package Tri approved. The server checks secret presence
  // and declarations, then Durable State atomically records budget,
  // System Instructions and Admin approvals and switches Spark.
  if (body.action === "activate-layer2b") {
    if (body.confirmLayer2B !== true) {
      return Response.json(
        { ok: false, reason: "layer2b-confirmation-required" },
        { status: 400 },
      );
    }
    const readiness = layer2bEnvReadiness(env);
    if (!readiness.ready) {
      return Response.json(
        { ok: false, reason: "layer2b-not-ready",
          blockers: readiness.blockers },
        { status: 409 },
      );
    }
    const result = await authority.activateLayer2B({
      approvedBySubject: principal.userId,
      approvedByEmail: principal.email,
      environment,
      approvalNonce: crypto.randomUUID().replaceAll("-", "").slice(0, 24),
      facts,
    });
    if (!result.ok) {
      return Response.json(result, { status: 409 });
    }
    if (!result.alreadyActivated) await writeCheckpoint();
    const status = await authority.layer2bStatus();
    const updatedFacts = capabilityFactsFromEnv(env, status, providerStatus);
    return Response.json({
      ...result,
      control: await authority.getControl(updatedFacts),
      layer2b: {
        activated: layer2bApprovalValid(env, status),
        ready: false,
        blockers: [],
        angelAiKnowledge: "ANGEL_AI_CHAT_PREVIEW_QUOTA_GOVERNED",
      },
    });
  }


  // One-touch provider package approved by Tri 30/12/2026. ANGEL AI
  // stays primary; Gemini, OpenAI and Muse Ember become explicit
  // specialists with separate 0.50/day and 10/month Durable ledgers.
  if (body.action === "activate-provider-package") {
    if (body.confirmProviderPackage !== true) {
      return Response.json(
        { ok: false, reason: "provider-package-confirmation-required" },
        { status: 400 },
      );
    }
    const readiness = providerPackageEnvReadiness(env);
    if (!readiness.ready) {
      return Response.json(
        { ok: false, reason: "provider-package-not-ready",
          blockers: readiness.blockers },
        { status: 409 },
      );
    }
    let result;
    try {
      result = await authority.activateProviderPackage({
        approvedBySubject: principal.userId,
        approvedByEmail: principal.email,
        environment,
        approvalNonce: crypto.randomUUID().replaceAll("-", "").slice(0, 24),
        facts,
      });
    } catch {
      return Response.json(
        { ok: false, reason: "provider-package-durable-unavailable" },
        { status: 503 },
      );
    }
    if (!result.ok) return Response.json(result, { status: 409 });
    try {
      // Always write, including alreadyActivated retries, so a prior
      // lost checkpoint response can heal on the next owner click.
      await writeCheckpoint();
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      return Response.json({
        ...result,
        ok: false,
        reason: /^audit-checkpoint-[a-z-]+$/.test(message)
          ? message : "audit-checkpoint-write-failed-after-activation",
      }, { status: 503 });
    }
    const [status, updatedProviderStatus] = await Promise.all([
      authority.layer2bStatus(),
      authority.providerPackageStatus(),
    ]);
    const updatedFacts = capabilityFactsFromEnv(env, status, updatedProviderStatus);
    return Response.json({
      ...result,
      control: await authority.getControl(updatedFacts),
      providerPackage: {
        activated: providerPackageApprovalValid(env, updatedProviderStatus),
        ready: false,
        blockers: [],
        dailyCapUsd: 0.5,
        monthlyCapUsd: 10,
        totalDailyCapUsd: 1.5,
        totalMonthlyCapUsd: 30,
        routes: [
          { provider: "google-gemini", model: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" },
          { provider: "openai", model: "gpt-6-luna", label: "GPT-6 Luna" },
          { provider: "meta-model-api", model: "muse-ember-1.1", label: "Muse Ember 1.1" },
        ],
        providerBudgets: updatedProviderStatus.providerBudgets,
      },
    });
  }

  // Step 1: authenticated approver creates a bound, expiring record.
  // Admin config approvals are computed server-side from the exact
  // candidate content; a client-supplied checksum is never trusted.
  if (body.action === "create-approval") {
    let configSha256: string | undefined;
    if (body.scope === "admin-control") {
      if (!body.config || !Number.isInteger(body.configVersion)) {
        return Response.json(
          { ok: false, reason: "approval-config-required" },
          { status: 400 },
        );
      }
      configSha256 = brainControlConfigSha256(
        { ...body.config, version: body.configVersion },
        facts,
      );
    } else if (body.scope === "admin-rollback") {
      if (!Number.isInteger(body.configVersion)) {
        return Response.json(
          { ok: false, reason: "approval-config-required" },
          { status: 400 },
        );
      }
      const snapshot = await authority.snapshot();
      const previous = snapshot.controlHistory[snapshot.controlHistory.length - 1];
      if (!previous) {
        return Response.json(
          { ok: false, reason: "rollback-target-unavailable" },
          { status: 409 },
        );
      }
      configSha256 = brainControlConfigSha256(
        { ...previous, version: body.configVersion },
        facts,
      );
    }
    const expiresAtUtc = typeof body.expiresAtUtc === "string"
      ? body.expiresAtUtc
      : new Date(Date.now() + 15 * 60_000).toISOString();
    const record = await authority.createApproval({
      id: String(body.approvalId ?? ""),
      scope: body.scope,
      approvedBySubject: principal.userId,
      approvedByEmail: principal.email,
      environment,
      configVersion: body.configVersion,
      configSha256,
      budgetVersion: body.budgetVersion,
      budgetApprovalId: body.budgetApprovalId,
      dailyCapUsd: body.dailyCapUsd,
      monthlyCapUsd: body.monthlyCapUsd,
      provider: body.provider,
      model: body.model,
      instructionsVersion: body.instructionsVersion,
      instructionsSha256: body.instructionsSha256,
      expiresAtUtc,
    });
    if (!record) return Response.json({ ok: false, reason: "approval-record-rejected" }, { status: 409 });
    await authority.appendAudit({
      requestId: crypto.randomUUID(), userId: principal.userId,
      action: "admin-control", model: "simulation", decision: "allow",
      reason: "admin-control-updated",
    });
    await writeCheckpoint();
    return Response.json({ ok: true, approval: record });
  }
  const approvalId = String(body.approvalId ?? "");
  const expectedVersion = Number(body.expectedVersion);
  if (!approvalId || !Number.isInteger(expectedVersion)) {
    return Response.json({ ok: false, reason: "bound-approval-required" }, { status: 400 });
  }
  let updated = null;
  if (body.action === "rollback") {
    updated = await authority.rollbackControl({
      expectedVersion, approvalId, approvedBySubject: principal.userId,
      approvedByEmail: principal.email, environment, facts,
    });
  } else if (body.action === "update" && body.config) {
    if (body.config.fallbackEnabled === true) {
      return Response.json({ ok: false, reason: "fallback-hard-locked-in-pilot" }, { status: 403 });
    }
    updated = await authority.updateControl({
      expectedVersion, approvalId, approvedBySubject: principal.userId,
      approvedByEmail: principal.email, environment,
      config: body.config, facts,
    });
  } else {
    return Response.json({ ok: false, reason: "unknown-action" }, { status: 400 });
  }
  if (!updated) {
    return Response.json(
      { ok: false, reason: "control-update-rejected-approval-version-or-capability" },
      { status: 409 },
    );
  }
  await authority.appendAudit({
    requestId: crypto.randomUUID(), userId: principal.userId,
    action: "admin-control", model: "simulation", decision: "allow",
    reason: body.action === "rollback" ? "admin-control-rollback" : "admin-control-updated",
  });
  await writeCheckpoint();
  return Response.json({ ok: true, control: updated });
}
