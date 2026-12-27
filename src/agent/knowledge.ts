// Kho kien thuc co trich nguon. MVP dung ban mock noi bo cua TRI.
// Giai doan 2: noi kho kien thuc ANGEL AI qua API noi bo co khoa rieng phia server
// va phan quyen theo pham vi doc, KHONG dung chung service_role cua ANGEL AI,
// khong sao chep toan bo kho ve TRI. Moi ket qua phai kem nguon de trich dan.

export interface KnowledgeHit {
  title: string;
  excerpt: string;
  source: string; // nguon trich dan bat buoc
  url?: string;
}

export interface KnowledgeProvider {
  name: string;
  search(query: string, limit?: number): Promise<KnowledgeHit[]>;
}

const MOCK_ENTRIES: (KnowledgeHit & { keywords: string[] })[] = [
  {
    title: "Master System Instructions V2.3.1",
    excerpt:
      "Sau su menh, tam nguyen tac Love den Responsibility, ba cau hoi kiem dinh y nghia. Day la tai lieu dinh huong, khong phai phe duyet thuc thi.",
    source: "Tai lieu lich su V2.3.1 - lumiel-master-system-instructions-v2-3-1-2026-12-24.md",
    keywords: ["v2.3.1", "su menh", "sứ mệnh", "nguyen tac", "nguyên tắc", "dinh huong", "định hướng"],
  },
  {
    title: "FUN Connector V1.1",
    excerpt:
      "TRI CONNECT tim nguoi phu hop, moi tu nguyen, huong dan tu dang ky Fun.Rich, de xuat qua, con nguoi duyet truoc khi chuyen. Khong spam, khong hua qua chac chan.",
    source: "TRI docs - lumiel-fun-connector-v1-1 (ten file lich su, chua doi)",
    keywords: ["connector", "qua", "quà", "nguoi moi", "người mới", "fun.rich"],
  },
  {
    title: "FUN AI Agent Constitution v1.0",
    excerpt:
      "Cha Vu Tru toi cao, Urantia la nen tang, rieng tu, giam sat con nguoi, nhat ky kiem toan, khong tu giao dich hay doi quyen khi chua duoc cap.",
    source: "FUN AI Agent Constitution v1.0 - 19/12/2026",
    keywords: ["hien phap", "hiến pháp", "constitution", "quyen", "quyền"],
  },
  {
    title: "Sach Urantia",
    excerpt:
      "Nen tang triet ly chu dao cua FUN. Phan biet nguyen ban, ban dich, dien giai, ung dung va sang tao; khong tu tao trich dan.",
    source: "urantia.fun.rich",
    url: "https://urantia.fun.rich",
    keywords: ["urantia", "sach", "sách"],
  },
];

export function searchMockKnowledge(query: string, limit = 3): KnowledgeHit[] {
  const q = query.toLowerCase();
  return MOCK_ENTRIES.filter((e) =>
    e.keywords.some((k) => q.includes(k)) ||
    e.title.toLowerCase().includes(q),
  )
    .slice(0, limit)
    .map(({ keywords: _keywords, ...hit }) => hit);
}

export class MockKnowledgeProvider implements KnowledgeProvider {
  name = "mock-knowledge";
  async search(query: string, limit = 3): Promise<KnowledgeHit[]> {
    return searchMockKnowledge(query, limit);
  }
}

// Giai doan 2: KnowledgeProvider HTTP goi cong noi bo ANGEL AI bang khoa rieng
// phia server, chi doc, kem trich nguon. LUU Y: cong phia ANGEL AI can xay rieng
// va Tri duyet truoc khi noi that; ma nay chua cham ANGEL AI production.
// Mac dinh tat; loi/timeout thi du phong mock de khong lam hong vong lap Agent.

import { fetchWithTimeout, type FetchFn } from "./http.ts";

export interface HttpKnowledgeConfig {
  url: string; // cong noi bo ANGEL AI (se xay rieng), vi du https://.../lumiel-knowledge
  apiKey: string; // khoa rieng cua TRI, chi o bien moi truong server
  timeoutMs?: number;
  fetchFn?: FetchFn;
  fallback?: KnowledgeProvider;
}

export class HttpKnowledgeProvider implements KnowledgeProvider {
  name = "angel-ai-knowledge-http";
  constructor(private config: HttpKnowledgeConfig) {
    if (!config.url || !config.apiKey) {
      throw new Error("Thieu URL hoac khoa rieng cho kho kien thuc ANGEL AI.");
    }
  }
  async search(query: string, limit = 3): Promise<KnowledgeHit[]> {
    try {
      const res = await fetchWithTimeout(
        this.config.fetchFn ?? fetch,
        this.config.url,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify({ query, limit, readOnly: true }),
        },
        this.config.timeoutMs ?? 10_000,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { hits?: unknown };
      if (!Array.isArray(data.hits)) throw new Error("Phan hoi thieu hits.");
      // Chi nhan ket qua co nguon trich dan; thieu nguon thi bo, khong bia.
      return data.hits
        .filter(
          (h): h is KnowledgeHit =>
            !!h &&
            typeof h === "object" &&
            typeof (h as KnowledgeHit).title === "string" &&
            typeof (h as KnowledgeHit).excerpt === "string" &&
            typeof (h as KnowledgeHit).source === "string" &&
            (h as KnowledgeHit).source.length > 0,
        )
        .slice(0, limit);
    } catch {
      const fallback = this.config.fallback ?? new MockKnowledgeProvider();
      return fallback.search(query, limit);
    }
  }
}

export interface KnowledgeEnv {
  ANGEL_AI_KNOWLEDGE_URL?: string;
  LUMIEL_ANGEL_AI_KNOWLEDGE_KEY?: string;
  AGENT_KNOWLEDGE_HTTP_ENABLED?: string;
}

export function createKnowledgeProviderFromEnv(
  env: KnowledgeEnv,
  fetchFn?: FetchFn,
): { provider: KnowledgeProvider; mode: "http" | "mock"; reason: string } {
  if (
    env.AGENT_KNOWLEDGE_HTTP_ENABLED === "true" &&
    env.ANGEL_AI_KNOWLEDGE_URL &&
    env.LUMIEL_ANGEL_AI_KNOWLEDGE_KEY
  ) {
    return {
      provider: new HttpKnowledgeProvider({
        url: env.ANGEL_AI_KNOWLEDGE_URL,
        apiKey: env.LUMIEL_ANGEL_AI_KNOWLEDGE_KEY,
        fetchFn,
      }),
      mode: "http",
      reason: "Da bat kho kien thuc ANGEL AI qua cong noi bo chi doc.",
    };
  }
  return {
    provider: new MockKnowledgeProvider(),
    mode: "mock",
    reason: "Kho kien thuc ANGEL AI chua duoc bat, dung mock noi bo.",
  };
}
