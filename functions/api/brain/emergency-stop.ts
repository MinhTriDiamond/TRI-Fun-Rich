// Admin Emergency Stop - Layer 2A Integration.
// Cloudflare Access JWT operator only, durable state authority.
// Fail closed when bindings are absent (this round provisions none).

import { IntegratedTriGateway } from "../../../src/brain/integration";
import {
  DurableStateClient,
  verifyAccessWithJwks,
  type DurableObjectStub,
} from "../../../src/brain/layer2a";
import { createFakeProvider } from "../../../src/brain/provider";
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
  if (!principal) {
    return Response.json({ ok: false, reason: "admin-auth-denied" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({})) as Record<string, unknown>;
  const stub: DurableObjectStub = env.TRI_BRAIN_STATE.get(
    env.TRI_BRAIN_STATE.idFromName("tri-brain-pilot-authority"),
  );
  const gateway = new IntegratedTriGateway({
    authority: new DurableStateClient(stub, env.TRI_BRAIN_INTERNAL_TOKEN),
    provider: createFakeProvider(),
    route: { provider: "fake", model: "fake", priceModel: "mock" },
    checkpointSecret: env.TRI_AUDIT_CHECKPOINT_SECRET,
  });
  const result = await gateway.adminEmergencyStop(
    principal,
    body.stopped === true,
    "operator-stop",
  );
  return Response.json(result, { status: result.ok ? 200 : 403 });
}
