// Kho kien thuc rieng cua TRI (duong b): nap nguon duoc duyet, tim kem trich nguon.
// Duong a la hoi truc tiep kho ANGEL AI qua cong noi bo chi doc (knowledge.ts).
// Nguyen tac: chi nguon da duoc nguoi co tham quyen duyet moi vao kho chinh thuc va
// duoc tim thay; nguon cho duyet khong bao gio tra ve nhu kien thuc chinh thuc.
// Moi ket qua kem nguon goc, phien ban, ngay nap, nguoi duyet. Khong co ket qua
// thi ghi ro chua kiem chung, khong bia. Ban nay la mock trong bo nho, chua nap
// du lieu that, chua cham ANGEL AI production. SQL nhap o agent-core-draft.sql.

import type { KnowledgeHit, KnowledgeProvider } from "./knowledge.ts";
import { newId, nowUtc } from "./types.ts";

export type KnowledgeSourceKind =
  | "constitution"
  | "master_instructions"
  | "cha_be_ly_guidance"
  | "fun_document"
  | "urantia"
  | "angel_ai_shared"
  | "other";

export interface KnowledgeSource {
  id: string;
  title: string;
  kind: KnowledgeSourceKind;
  origin: string; // nguon goc: file, link, nguoi chuyen giao
  version: string;
  approvedBy?: string; // nguoi duyet dua vao kho chinh thuc
  approvedAtUtc?: string;
  ingestedAtUtc: string;
  status: "pending_review" | "approved" | "rejected" | "retired";
  urantiaPaperSection?: string; // vi du "Paper 1, Section 1" neu la Urantia
}

export interface KnowledgeChunk {
  id: string;
  sourceId: string;
  text: string;
  locator?: string; // trang, muc, Paper/Section, dong
}

export interface CitedKnowledgeHit extends KnowledgeHit {
  sourceId: string;
  version: string;
  approvedBy: string;
  locator?: string;
}

export class LumielKnowledgeStore implements KnowledgeProvider {
  name = "lumiel-knowledge-store";
  private sources = new Map<string, KnowledgeSource>();
  private chunks: KnowledgeChunk[] = [];

  // Nap nguon: mac dinh cho duyet. Chi khi co nguoi duyet ro rang moi thanh chinh thuc.
  ingestSource(
    input: Omit<KnowledgeSource, "id" | "ingestedAtUtc" | "status"> & {
      status?: KnowledgeSource["status"];
    },
    chunks: { text: string; locator?: string }[],
    now: Date = new Date(),
  ): KnowledgeSource {
    if (input.status === "approved" && !input.approvedBy) {
      throw new Error(
        "Nguon chinh thuc bat buoc co nguoi duyet (approvedBy).",
      );
    }
    const source: KnowledgeSource = {
      ...input,
      id: newId("ksource"),
      ingestedAtUtc: nowUtc(now),
      status: input.status ?? "pending_review",
      approvedAtUtc:
        input.status === "approved" ? nowUtc(now) : input.approvedAtUtc,
    };
    this.sources.set(source.id, source);
    for (const c of chunks) {
      this.chunks.push({
        id: newId("kchunk"),
        sourceId: source.id,
        text: c.text,
        locator: c.locator,
      });
    }
    return source;
  }

  approveSource(sourceId: string, approvedBy: string, now: Date = new Date()): KnowledgeSource {
    const source = this.sources.get(sourceId);
    if (!source) throw new Error(`Nguon khong ton tai: ${sourceId}`);
    source.status = "approved";
    source.approvedBy = approvedBy;
    source.approvedAtUtc = nowUtc(now);
    return source;
  }

  listSources(status?: KnowledgeSource["status"]): KnowledgeSource[] {
    return [...this.sources.values()].filter(
      (s) => !status || s.status === status,
    );
  }

  // Chi tim trong nguon da duyet. Ket qua luon kem trich nguon day du.
  async searchCited(query: string, limit = 3): Promise<CitedKnowledgeHit[]> {
    const q = query.toLowerCase();
    const terms = q.split(/\s+/).filter((t) => t.length > 2);
    const hits: CitedKnowledgeHit[] = [];
    for (const chunk of this.chunks) {
      const source = this.sources.get(chunk.sourceId);
      if (!source || source.status !== "approved") continue;
      const haystack = `${source.title} ${chunk.text}`.toLowerCase();
      if (!terms.some((t) => haystack.includes(t))) continue;
      hits.push({
        title: source.title,
        excerpt: chunk.text.slice(0, 500),
        source: `${source.origin} - phien ban ${source.version}, duyet boi ${source.approvedBy}`,
        sourceId: source.id,
        version: source.version,
        approvedBy: source.approvedBy ?? "",
        locator: chunk.locator ?? source.urantiaPaperSection,
      });
      if (hits.length >= limit) break;
    }
    return hits;
  }

  async search(query: string, limit = 3): Promise<KnowledgeHit[]> {
    return this.searchCited(query, limit);
  }
}

// Tra loi kien thuc co trang thai kiem chung ro rang cho tang tren dung.
export async function answerWithCitations(
  provider: KnowledgeProvider,
  query: string,
  limit = 3,
): Promise<{
  verified: boolean;
  hits: KnowledgeHit[];
  note: string;
}> {
  const hits = (await provider.search(query, limit)).filter(
    (h) => h.source && h.source.length > 0,
  );
  if (hits.length === 0) {
    return {
      verified: false,
      hits: [],
      note: "Chua kiem chung: kho kien thuc chua co nguon duoc duyet cho cau hoi nay, khong tu bia tra loi.",
    };
  }
  return {
    verified: true,
    hits,
    note: "Ket qua kem nguon trich dan; phan biet nguyen ban, dien giai va ung dung khi trinh bay.",
  };
}

// Kho mau de test: nguon da duyet va nguon cho duyet (khong duoc tim thay).
export function createMockLumielKnowledgeStore(): LumielKnowledgeStore {
  const store = new LumielKnowledgeStore();
  store.ingestSource(
    {
      title: "FUN AI Agent Constitution v1.0",
      kind: "constitution",
      origin: "Hien phap FUN AI Agent ngay 19/12/2026, Tri chuyen 20/12/2026",
      version: "v1.0",
      approvedBy: "Tri",
      status: "approved",
    },
    [
      {
        text: "Cha Vu Tru toi cao, Urantia la nen tang, Chan Thien My, rieng tu, giam sat con nguoi, nhat ky kiem toan, khong tu giao dich khi chua duoc cap quyen.",
        locator: "Dieu khoan nen tang",
      },
    ],
  );
  store.ingestSource(
    {
      title: "Tai lieu chua duyet (mau)",
      kind: "other",
      origin: "Nguon mau cho duyet, khong vao kho chinh thuc",
      version: "draft",
      status: "pending_review",
    },
    [{ text: "Noi dung mau chua duyet ve Hien phap, khong duoc tra ve." }],
  );
  return store;
}
