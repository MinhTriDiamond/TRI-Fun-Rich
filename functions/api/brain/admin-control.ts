// Admin Control Panel API - Layer 2A Integration, flexible hybrid.
// Private Preview only, Cloudflare Access operator only. Toggles never
// grant keys, budget, or real-call permission: server capability facts
// gate every real provider/model. Changes are versioned, approved,
// audited, and rollback-capable. Fail closed without bindings.

import { environmentGuard } from "../../../src/brain/gateway";
import {
  DurableStateClient,
  verifyAccessWithJwks,
  type DurableObjectStub,
} from "../../../src/brain/layer2a";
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
  if (!guard.ok || !env.TRI_BRAIN_STATE || !env.TRI_BRAIN_CHECKPOINT ||
      !env.TRI_BRAIN_INTERNAL_TOKEN || !env.TRI_AUDIT_CHECKPOINT_SECRET ||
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
  const writeCheckpoint = async () => {
    const checkpoint = await authority.auditCheckpoint(env.TRI_AUDIT_CHECKPOINT_SECRET!);
    const cpStub = env.TRI_BRAIN_CHECKPOINT!.get(
      env.TRI_BRAIN_CHECKPOINT!.idFromName("tri-brain-audit-checkpoint"),
    );
    const response = await cpStub.fetch(new Request(
      "https://tri-brain-checkpoint/checkpoint-put",
      { method: "POST", headers: { "content-type": "application/json",
          "x-tri-internal-token": env.TRI_BRAIN_INTERNAL_TOKEN! },
        body: JSON.stringify(checkpoint) },
    ));
    if (!response.ok) throw new Error("checkpoint-store-unavailable");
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
  // Step 1: authenticated approver creates a bound, expiring record.
  if (body.action === "create-approval") {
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
      budgetVersion: body.budgetVersion,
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
      action: "admin-control", model: "fake", decision: "allow",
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
  } else if (body.action === "emergency-stop") {
    if (typeof body.stopped !== "boolean") {
      return Response.json({ ok: false, reason: "stopped-boolean-required" }, { status: 400 });
    }
    if (!body.stopped) {
      if (body.confirmResume !== true) {
        return Response.json({ ok: false, reason: "resume-confirmation-required" }, { status: 400 });
      }
      const consumed = await authority.consumeEmergencyResumeApproval({
        approvalId, subject: principal.userId, email: principal.email, environment,
      });
      if (!consumed) return Response.json({ ok: false, reason: "resume-approval-invalid" }, { status: 403 });
    }
    const emergency = await authority.setEmergencyStop(body.stopped, "operator-stop");
    await authority.appendAudit({
      requestId: crypto.randomUUID(), userId: principal.userId,
      action: "emergency-stop", model: "fake",
      decision: body.stopped ? "deny" : "allow", reason: "emergency-stop",
    });
    await writeCheckpoint();
    return Response.json({ ok: true, emergency });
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
    action: "admin-control", model: "fake", decision: "allow",
    reason: body.action === "rollback" ? "admin-control-rollback" : "admin-control-updated",
  });
  await writeCheckpoint();
  return Response.json({ ok: true, control: updated });

}
