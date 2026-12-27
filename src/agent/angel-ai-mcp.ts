// Duong ket noi chinh thuc TRI -> ANGEL AI qua MCP.
// ANGEL AI da co MCP server voi hai cong cu chi doc: ask_angel (hoi ANGEL AI,
// tra loi dua kho kien thuc FUN Kingdom) va search_knowledge (tim ngu nghia kho
// kien thuc cong khai kem diem tuong dong). TRI goi bang khoa rieng pham vi
// chi doc, qua policy check. KHONG sao chep bo nho hay tro chuyen nguoi dung cua
// ANGEL AI. Chi xuat ban sao chon loc cac nguon da duyet vao kho rieng TRI khi
// Tri phe duyet, kem nguon goc (knowledge-store.ts).
// CHUA KIEM CHUNG endpoint that va xac thuc: khi noi that can Tri cap khoa rieng
// va xac nhan dia chi MCP. Mac dinh tat, test dung mock.

import type { FetchFn } from "./http.ts";
import type { KnowledgeHit, KnowledgeProvider } from "./knowledge.ts";
import { MockKnowledgeProvider } from "./knowledge.ts";
import { McpClient, type McpServerConfig } from "./mcp.ts";

export const ANGEL_AI_MCP_ALLOWED_TOOLS = {
  ask_angel: "read",
  search_knowledge: "read",
} as const;

export interface AngelAiMcpEnv {
  ANGEL_AI_MCP_URL?: string;
  LUMIEL_ANGEL_AI_MCP_KEY?: string;
  AGENT_ANGEL_AI_MCP_ENABLED?: string;
}

export function angelAiMcpServerConfig(env: AngelAiMcpEnv): McpServerConfig {
  return {
    name: "angel-ai",
    url: env.ANGEL_AI_MCP_URL ?? "",
    apiKey: env.LUMIEL_ANGEL_AI_MCP_KEY,
    enabled:
      env.AGENT_ANGEL_AI_MCP_ENABLED === "true" &&
      !!env.ANGEL_AI_MCP_URL &&
      !!env.LUMIEL_ANGEL_AI_MCP_KEY,
    allowedTools: { ...ANGEL_AI_MCP_ALLOWED_TOOLS },
  };
}

export function createAngelAiMcpClient(
  env: AngelAiMcpEnv,
  fetchFn?: FetchFn,
): McpClient {
  return new McpClient([angelAiMcpServerConfig(env)], { fetchFn });
}

// KnowledgeProvider dung search_knowledge cua ANGEL AI MCP, kem trich nguon.
// Loi hoac chua bat thi du phong mock, khong lam hong vong lap Agent.
export class AngelAiMcpKnowledgeProvider implements KnowledgeProvider {
  name = "angel-ai-mcp-knowledge";
  constructor(
    private client: McpClient,
    private fallback: KnowledgeProvider = new MockKnowledgeProvider(),
  ) {}

  async search(query: string, limit = 3): Promise<KnowledgeHit[]> {
    try {
      const result = (await this.client.callTool("angel-ai", "search_knowledge", {
        query,
        limit,
      })) as {
        structuredContent?: { hits?: unknown };
        content?: { type?: string; text?: string }[];
      };
      let hits: unknown = result?.structuredContent?.hits;
      if (!Array.isArray(hits) && result?.content?.[0]?.text) {
        try {
          const parsed = JSON.parse(result.content[0].text) as {
            hits?: unknown;
          };
          hits = parsed.hits;
        } catch {
          hits = undefined;
        }
      }
      if (!Array.isArray(hits)) throw new Error("Phan hoi MCP thieu hits.");
      return hits
        .filter(
          (h): h is KnowledgeHit =>
            !!h &&
            typeof h === "object" &&
            typeof (h as KnowledgeHit).title === "string" &&
            typeof (h as KnowledgeHit).excerpt === "string" &&
            typeof (h as KnowledgeHit).source === "string" &&
            (h as KnowledgeHit).source.length > 0,
        )
        .slice(0, limit)
        .map((h) => ({ ...h, source: `ANGEL AI MCP - ${h.source}` }));
    } catch {
      return this.fallback.search(query, limit);
    }
  }

  // Hoi ANGEL AI truc tiep (chi doc). Tra ve nguyen ket qua MCP de tang tren
  // trinh bay kem nguon; khong luu tro chuyen nguoi dung cua ANGEL AI.
  async askAngel(question: string): Promise<unknown> {
    return this.client.callTool("angel-ai", "ask_angel", { question });
  }
}
