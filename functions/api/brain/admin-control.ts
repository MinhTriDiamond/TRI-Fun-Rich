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
import { capabilityFactsFromEnv, type ChatEnv } from "../chat";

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
  const facts = capabilityFactsFromEnv(env);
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
  const checkpointReady = async () => {
    if (!checkpointStore || !env.TRI_AUDIT_CHECKPOINT_SECRET) return false;
    try {
      await recoverAuditCheckpoint(
        authority, checkpointStore, env.TRI_AUDIT_CHECKPOINT_SECRET,
        { allowSecretRotation:
            env.TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED === "true" },
      );
      return true;
    } catch {
      return false;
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
    const [control, emergency, snapshot] = await Promise.all([
      authority.getControl(facts),
      authority.emergency(),
      authority.snapshot(),
    ]);
    return Response.json({
      ok: true,
      control,
      emergency,
      budget: {
        dailyCapUsd: snapshot.dailyCapUsd,
        monthlyCapUsd: snapshot.monthlyCapUsd,
        budgetVersion: snapshot.budgetVersion,
        budgetApprovalId: snapshot.budgetApprovalId,
        capBreached: snapshot.capBreached,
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

  if (!(await checkpointReady())) {
    return Response.json(
      { ok: false, reason: "audit-checkpoint-unavailable" },
      { status: 503 },
    );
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
