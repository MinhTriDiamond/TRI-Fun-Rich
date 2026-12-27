// Tao client bon ket noi tu bien moi truong. Mac dinh tat het:
// tung ket noi chi bat khi Tri dat co bat ro rang va cap khoa rieng phia server.

import type { FetchFn } from "../http.ts";
import { CloudflareClient } from "./cloudflare.ts";
import { GitHubClient } from "./github.ts";
import { LovableClient } from "./lovable.ts";
import { SupabaseClient } from "./supabase.ts";

export * from "./base.ts";
export * from "./github.ts";
export * from "./cloudflare.ts";
export * from "./supabase.ts";
export * from "./lovable.ts";

export interface ConnectorsEnv {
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

function list(value?: string): string[] {
  return (value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

export function createConnectorsFromEnv(
  env: ConnectorsEnv,
  fetchFn?: FetchFn,
) {
  const github = new GitHubClient({
    enabled: env.LUMIEL_GITHUB_ENABLED === "true",
    apiKey: env.LUMIEL_GITHUB_TOKEN,
    allowedRepos: list(env.LUMIEL_GITHUB_REPOS),
    fetchFn,
  });
  const cloudflare = new CloudflareClient({
    enabled: env.LUMIEL_CLOUDFLARE_ENABLED === "true",
    apiKey: env.LUMIEL_CLOUDFLARE_API_TOKEN,
    accountId: env.LUMIEL_CLOUDFLARE_ACCOUNT_ID ?? "",
    allowedProjects: list(env.LUMIEL_CLOUDFLARE_PROJECTS),
    fetchFn,
  });
  const supabase = new SupabaseClient({
    enabled: env.LUMIEL_SUPABASE_ENABLED === "true",
    apiKey: env.LUMIEL_SUPABASE_SERVICE_ROLE_KEY,
    projectUrl: env.SUPABASE_URL ?? "",
    allowedTables: list(env.LUMIEL_SUPABASE_TABLES),
    managementToken: env.LUMIEL_SUPABASE_MANAGEMENT_TOKEN,
    projectRef: env.LUMIEL_SUPABASE_PROJECT_REF,
    fetchFn,
  });
  const lovable = new LovableClient({
    enabled: env.LUMIEL_LOVABLE_ENABLED === "true",
    apiKey: env.LUMIEL_LOVABLE_API_KEY,
    mcpUrl: env.LUMIEL_LOVABLE_MCP_URL,
    allowedProjectIds: list(env.LUMIEL_LOVABLE_PROJECTS),
    fetchFn,
  });
  return {
    github,
    cloudflare,
    supabase,
    lovable,
    status: [
      { id: "github", enabled: github.isEnabled },
      { id: "cloudflare", enabled: cloudflare.isEnabled },
      { id: "supabase", enabled: supabase.isEnabled },
      { id: "lovable", enabled: lovable.isEnabled && !!env.LUMIEL_LOVABLE_MCP_URL },
    ],
  };
}
