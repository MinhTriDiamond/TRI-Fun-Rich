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
  if (!guard.ok || !env.TRI_BRAIN_STATE || !env.TRI_BRAIN_INTERNAL_TOKEN ||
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
  const body = await request.json().catch(() => ({})) as Record<string, any>;
  const approvalId = String(body.approvalId ?? "");
  const expectedVersion = Number(body.expectedVersion);
  if (body.confirmApproval !== true || !approvalId ||
      !Number.isInteger(expectedVersion)) {
    return Response.json(
      { ok: false, reason: "versioned-approval-required" },
      { status: 400 },
    );
  }
  let updated = null;
  if (body.action === "rollback") {
    updated = await authority.rollbackControl({
      expectedVersion, approvalId, approvedBy: "minh-tri", facts,
    });
  } else if (body.action === "update" && body.config) {
    updated = await authority.updateControl({
      expectedVersion, approvalId, approvedBy: "minh-tri",
      config: body.config, facts,
    });
  } else if (body.action === "emergency-stop") {
    const emergency = await authority.setEmergencyStop(
      body.stopped === true, "operator-stop",
    );
    await authority.appendAudit({
      requestId: crypto.randomUUID(),
      userId: principal.userId,
      action: "emergency-stop",
      model: "fake",
      decision: body.stopped === true ? "deny" : "allow",
      reason: "emergency-stop",
    });
    return Response.json({ ok: true, emergency });
  } else {
    return Response.json({ ok: false, reason: "unknown-action" }, { status: 400 });
  }
  if (!updated) {
    return Response.json(
      { ok: false, reason: "control-update-rejected-version-or-capability" },
      { status: 409 },
    );
  }
  await authority.appendAudit({
    requestId: crypto.randomUUID(),
    userId: principal.userId,
    action: "admin-control",
    model: "fake",
    decision: "allow",
    reason: body.action === "rollback"
      ? "admin-control-rollback"
      : "admin-control-updated",
  });
  return Response.json({ ok: true, control: updated });
}
