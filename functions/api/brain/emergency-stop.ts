// Admin Emergency Stop - Layer 2A Integration.
// Cloudflare Access JWT operator only, durable state authority.
// Fail closed when bindings are absent (this round provisions none).

import { IntegratedTriGateway } from "../../../src/brain/integration";
import {
  DurableStateClient,
  verifyAccessWithJwks,
  type DurableObjectStub,
} from "../../../src/brain/layer2a";
import { createSimulationProvider } from "../../../src/brain/provider";
import { environmentGuard } from "../../../src/brain/gateway";
import type { ChatEnv } from "../chat";

export async function onRequest(context: {
  request: Request;
  env?: ChatEnv;
}): Promise<Response> {
  const { request } = context;
  const env = context.env ?? {};
  if (request.method !== "POST") {
    return Response.json({ ok: false, reason: "method-not-allowed" }, { status: 405 });
  }
  const guard = environmentGuard(new URL(request.url).hostname, {
    environment: env.TRI_BRAIN_ENVIRONMENT,
    deployment: env.TRI_BRAIN_DEPLOYMENT,
  });
  // Checkpoint binding/secret are not prerequisites for STOP. The
  // gateway still requires them for RESUME and reports STOP audit
  // recording as pending recovery when checkpoint is unavailable.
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
  if (!principal) {
    return Response.json({ ok: false, reason: "admin-auth-denied" }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try { body = await request.json() as Record<string, unknown>; }
  catch { return Response.json({ ok: false, reason: "invalid-json" }, { status: 400 }); }
  if (typeof body.stopped !== "boolean") {
    return Response.json({ ok: false, reason: "stopped-boolean-required" }, { status: 400 });
  }
  const stub: DurableObjectStub = env.TRI_BRAIN_STATE.get(
    env.TRI_BRAIN_STATE.idFromName("tri-brain-pilot-authority"),
  );
  const checkpointStore = env.TRI_BRAIN_CHECKPOINT ? {
    async get() {
      const cpStub = env.TRI_BRAIN_CHECKPOINT!.get(
        env.TRI_BRAIN_CHECKPOINT!.idFromName("tri-brain-audit-checkpoint"),
      );
      const r = await cpStub.fetch(new Request("https://tri-brain-checkpoint/checkpoint-get", {
        headers: { "x-tri-internal-token": env.TRI_BRAIN_INTERNAL_TOKEN! },
      }));
      const parsed = await r.json().catch(() => null) as any;
      if (!r.ok || !parsed?.ok) throw new Error("checkpoint-store-unavailable");
      return parsed.value;
    },
    async put(checkpoint: unknown, options?: { rotateSignature?: boolean }) {
      const cpStub = env.TRI_BRAIN_CHECKPOINT!.get(
        env.TRI_BRAIN_CHECKPOINT!.idFromName("tri-brain-audit-checkpoint"),
      );
      const r = await cpStub.fetch(new Request("https://tri-brain-checkpoint/checkpoint-put", {
        method: "POST",
        headers: { "content-type": "application/json",
          "x-tri-internal-token": env.TRI_BRAIN_INTERNAL_TOKEN! },
        body: JSON.stringify({
          ...(checkpoint as Record<string, unknown>),
          rotateSignature: options?.rotateSignature === true,
        }),
      }));
      if (!r.ok) throw new Error("checkpoint-store-unavailable");
    },
  } : undefined;
  const gateway = new IntegratedTriGateway({
    authority: new DurableStateClient(stub, env.TRI_BRAIN_INTERNAL_TOKEN),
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
    { approvalId: String(body.approvalId ?? ""),
      environment: env.TRI_BRAIN_ENVIRONMENT ?? "",
      confirmResume: body.confirmResume === true },
  );
  return Response.json(result, { status: result.ok ? 200 : 403 });
}
