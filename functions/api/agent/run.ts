// Cloudflare Pages Function: POST /api/agent/run
// Lop mong goi TRI - Triumph Agent Core phia server. Khoa API chi doc tu bien moi truong bi mat.
// AN TOAN MAC DINH: chi chay khi AGENT_API_ENABLED=true, co token quan tri Supabase
// hop le trong danh sach cho phep, va trong gioi han tan suat theo tai khoan/IP.

import { verifyAdminRequest } from "../../../src/agent/auth.ts";
import { BudgetGuard } from "../../../src/agent/budget.ts";
import { ConnectorError, RateLimiter, type FetchFn } from "../../../src/agent/http.ts";
import { createProviderFromEnv } from "../../../src/agent/model-gateway.ts";
import { AgentRuntime } from "../../../src/agent/runtime.ts";
import { createStoreFromEnv } from "../../../src/agent/supabase-store.ts";

export interface AgentRunEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  AGENT_API_ENABLED?: string;
  AGENT_DAILY_BUDGET_USD?: string;
  AGENT_MONTHLY_BUDGET_USD?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  AGENT_ADMIN_EMAILS?: string;
  AGENT_ADMIN_USER_IDS?: string;
  LUMIEL_SUPABASE_SERVICE_ROLE_KEY?: string;
  AGENT_SUPABASE_STORE_ENABLED?: string;
  AGENT_RATE_LIMIT_PER_MINUTE?: string;
}

const MAX_BODY_BYTES = 16_384;
const limiters = new Map<number, RateLimiter>();
function limiterFor(env: AgentRunEnv): RateLimiter {
  const max = Number(env.AGENT_RATE_LIMIT_PER_MINUTE ?? 10);
  if (!limiters.has(max)) limiters.set(max, new RateLimiter(max, 60_000));
  return limiters.get(max)!;
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

export async function handleAgentRun(
  request: Request,
  env: AgentRunEnv,
  fetchFn: FetchFn = fetch,
): Promise<Response> {
  if (env.AGENT_API_ENABLED !== "true") {
    return json(
      { ok: false, error: "TRI - Triumph Agent API chua duoc bat (AGENT_API_ENABLED)." },
      503,
    );
  }
  let admin;
  try {
    admin = await verifyAdminRequest(request, env, fetchFn);
  } catch (err) {
    if (err instanceof ConnectorError) {
      return json({ ok: false, error: err.message }, err.status ?? 401);
    }
    throw err;
  }
  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const rate = limiterFor(env).check(`${admin.userId}:${ip}`);
  if (!rate.allowed) {
    return json(
      {
        ok: false,
        error: `Vuot gioi han tan suat, thu lai sau ${rate.retryAfterMs}ms.`,
      },
      429,
    );
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return json({ ok: false, error: "Noi dung gui qua lon." }, 413);
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: "JSON khong hop le." }, 400);
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  if (!title || title.length > 200 || description.length > 4000) {
    return json(
      { ok: false, error: "Thieu tieu de muc tieu hoac noi dung qua dai." },
      400,
    );
  }

  const { provider, mode } = createProviderFromEnv(env);
  const { store, mode: storeMode } = createStoreFromEnv(env, fetchFn);
  const runtime = new AgentRuntime({
    store,
    provider,
    budget: new BudgetGuard({
      dailyCapUsd: Number(env.AGENT_DAILY_BUDGET_USD ?? 0),
      monthlyCapUsd: Number(env.AGENT_MONTHLY_BUDGET_USD ?? 0),
    }),
  });
  const run = await runtime.run(
    { title, description, requestedBy: admin.email || admin.userId },
    {
      idempotencyKey:
        typeof body.idempotencyKey === "string"
          ? body.idempotencyKey
          : undefined,
    },
  );
  return json({
    ok: true,
    agent: "TRI - Triumph",
    company: "TRI",
    providerMode: mode,
    storeMode,
    run: {
      id: run.id,
      status: run.status,
      summary: run.summary,
      estimatedCostUsd: run.estimatedCostUsd,
      steps: run.steps.map((s) => ({
        title: s.plan.title,
        status: s.status,
        verdict: s.decision?.verdict,
        output: s.output,
        approvalId: s.approvalId,
      })),
    },
  });
}

export async function onRequestPost(context: {
  request: Request;
  env: AgentRunEnv;
}): Promise<Response> {
  return handleAgentRun(context.request, context.env);
}

export async function onRequest(context: {
  request: Request;
  env: AgentRunEnv;
}): Promise<Response> {
  if (context.request.method !== "POST") {
    return json({ ok: false, error: "Chi ho tro POST." }, 405);
  }
  return onRequestPost(context);
}
