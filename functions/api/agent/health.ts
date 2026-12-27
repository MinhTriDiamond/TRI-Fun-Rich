// Cloudflare Pages Function: GET /api/agent/health
// Chi bao trang thai cau hinh, khong bao gio lo khoa API.
// Mac dinh AGENT_API_ENABLED chua bat thi endpoint run van khoa, health chi de kiem tra.

import { POLICY_VERSION } from "../../../src/agent/constitution.ts";
import { createProviderFromEnv } from "../../../src/agent/model-gateway.ts";
import { createConnectorsFromEnv } from "../../../src/agent/connectors/index.ts";
import { createKnowledgeProviderFromEnv } from "../../../src/agent/knowledge.ts";
import { listTools } from "../../../src/agent/tools.ts";

interface Env {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  AGENT_API_ENABLED?: string;
  AGENT_DAILY_BUDGET_USD?: string;
  AGENT_MONTHLY_BUDGET_USD?: string;
  AGENT_SUPABASE_STORE_ENABLED?: string;
  LUMIEL_MCP_ENABLED?: string;
  ANGEL_AI_KNOWLEDGE_URL?: string;
  LUMIEL_ANGEL_AI_KNOWLEDGE_KEY?: string;
  AGENT_KNOWLEDGE_HTTP_ENABLED?: string;
  LUMIEL_GITHUB_ENABLED?: string;
  LUMIEL_GITHUB_TOKEN?: string;
  LUMIEL_GITHUB_REPOS?: string;
  LUMIEL_CLOUDFLARE_ENABLED?: string;
  LUMIEL_CLOUDFLARE_API_TOKEN?: string;
  LUMIEL_CLOUDFLARE_ACCOUNT_ID?: string;
  LUMIEL_CLOUDFLARE_PROJECTS?: string;
  LUMIEL_SUPABASE_ENABLED?: string;
  LUMIEL_SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_URL?: string;
  LUMIEL_SUPABASE_TABLES?: string;
  LUMIEL_SUPABASE_MANAGEMENT_TOKEN?: string;
  LUMIEL_SUPABASE_PROJECT_REF?: string;
  LUMIEL_LOVABLE_ENABLED?: string;
  LUMIEL_LOVABLE_API_KEY?: string;
  LUMIEL_LOVABLE_MCP_URL?: string;
  LUMIEL_LOVABLE_PROJECTS?: string;
}

export async function onRequestGet(context: {
  env: Env;
}): Promise<Response> {
  const { mode, reason } = createProviderFromEnv(context.env);
  return Response.json({
    ok: true,
    service: "tri-triumph-agent-core",
    agent: "TRI - Triumph",
    agentQualities: "Tenacity, Resilience, Intelligence",
    agentQualitiesVi: "Kiên trì, Bền bỉ, Trí tuệ",
    company: "TRI",
    enabled: context.env.AGENT_API_ENABLED === "true",
    providerMode: mode,
    providerReason: reason,
    policyVersion: POLICY_VERSION,
    dailyBudgetCapUsd: Number(context.env.AGENT_DAILY_BUDGET_USD ?? 0),
    monthlyBudgetCapUsd: Number(context.env.AGENT_MONTHLY_BUDGET_USD ?? 0),
    tools: listTools().map((t) => t.name),
    knowledgeProvider: createKnowledgeProviderFromEnv(context.env).mode,
    storeMode:
      context.env.AGENT_SUPABASE_STORE_ENABLED === "true"
        ? "supabase"
        : "in-memory",
    mcpEnabled: context.env.LUMIEL_MCP_ENABLED === "true",
    connectors: createConnectorsFromEnv(context.env).status,
    timeUtc: new Date().toISOString(),
  });
}
