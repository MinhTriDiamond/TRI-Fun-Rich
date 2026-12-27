// Registry cong cu cua TRI - Triumph trong cong ty TRI. MVP chi co cong cu DOC va SOAN NHAP.
// Khong co cong cu gui tin that, dang bai that hay chuyen tien trong MVP nay.
// Cong cu nhay cam sau nay phai khai bao actionKind nhay cam de policy bat REVIEW.

import { searchMockKnowledge } from "./knowledge.ts";
import { ROOMS, type ActionKind, type RoomName } from "./types.ts";

export type ToolRisk = "read_only" | "draft" | "sensitive";

export interface ToolDefinition {
  name: string;
  room: RoomName;
  risk: ToolRisk;
  actionKind: ActionKind;
  description: string;
  // Schema don gian: ten truong -> "string" (bat buoc) hoac "string?" (tuy chon)
  inputSchema: Record<string, "string" | "string?">;
  handler: (input: Record<string, unknown>) => unknown;
}

function str(input: Record<string, unknown>, key: string): string {
  const v = input[key];
  return typeof v === "string" ? v : "";
}

export const TOOLS: ToolDefinition[] = [
  {
    name: "get_company_status",
    room: "TRI STEWARDSHIP",
    risk: "read_only",
    actionKind: "read_only",
    description: "Doc trang thai tong quan cua cong ty TRI va Agent TRI - Triumph (ban MVP: thong tin tinh, chua noi database that).",
    inputSchema: {},
    handler: () => ({
      company: "TRI",
      agent: "TRI - Triumph",
      agentQualities: "Tenacity, Resilience, Intelligence - Kiên trì, Bền bỉ, Trí tuệ",
      identity: "TRI - Triumph dieu phoi 12 phong chuc nang cua cong ty TRI",
      production: "https://lumiel999.pages.dev",
      agentCore: "MVP local, mock provider, chua ket noi API tra phi",
      budgetUsd: 0,
      note: "So lieu that se doc tu Supabase o giai doan sau, khi duoc phe duyet.",
    }),
  },
  {
    name: "list_rooms",
    room: "TRI STEWARDSHIP",
    risk: "read_only",
    actionKind: "read_only",
    description: "Liet ke 12 phong chuc nang cua cong ty TRI do TRI - Triumph dieu phoi.",
    inputSchema: {},
    handler: () => ({ rooms: [...ROOMS] }),
  },
  {
    name: "draft_message",
    room: "TRI CONNECT",
    risk: "draft",
    actionKind: "internal_draft",
    description: "Soan nhap tin nhan noi bo. Chi tao ban nhap, KHONG gui di dau.",
    inputSchema: { topic: "string", audience: "string?" },
    handler: (input) => ({
      draft: true,
      sent: false,
      topic: str(input, "topic"),
      audience: str(input, "audience") || "chua xac dinh",
      text:
        `Ban nhap ve "${str(input, "topic")}": ` +
        "Kinh chao anh chi, TRI - Triumph xin gioi thieu FUN Ecosystem va chuong trinh " +
        "Qua Tang Nam Moi. Day la ban nhap noi bo, can con nguoi duyet truoc khi gui.",
    }),
  },
  {
    name: "create_task_proposal",
    room: "TRI STEWARDSHIP",
    risk: "draft",
    actionKind: "internal_draft",
    description: "De xuat mot viec can lam. Chi la de xuat, chua ghi vao he thong that.",
    inputSchema: { title: "string", detail: "string?" },
    handler: (input) => ({
      proposal: true,
      saved: false,
      title: str(input, "title"),
      detail: str(input, "detail"),
      nextStep: "Cho con nguoi duyet roi moi ghi vao bang cong viec that.",
    }),
  },
  {
    name: "search_knowledge",
    room: "TRI WISDOM",
    risk: "read_only",
    actionKind: "read_only",
    description: "Tim kien thuc co trich nguon (MVP: kho mock cua TRI - Triumph; giai doan 2 noi kho ANGEL AI qua API noi bo co khoa rieng).",
    inputSchema: { query: "string" },
    handler: (input) => ({
      provider: "mock-knowledge",
      hits: searchMockKnowledge(str(input, "query")),
      note: "Moi ket qua kem nguon trich dan; khong co ket qua thi ghi chua kiem chung, khong tu bia.",
    }),
  },
  {
    name: "summarize_request",
    room: "TRI ONBOARDING",
    risk: "read_only",
    actionKind: "read_only",
    description: "Tom tat mot yeu cau dang van ban thanh cac y chinh (MVP: trich dan ngan, chua dung AI that).",
    inputSchema: { text: "string" },
    handler: (input) => {
      const text = str(input, "text").trim();
      const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
      return {
        characters: text.length,
        summary: sentences.slice(0, 3).join(" "),
        note: "Tom tat co hoc o MVP; ban dung model that se thay o giai doan sau.",
      };
    },
  },
];

const registry = new Map(TOOLS.map((t) => [t.name, t]));

export function listTools(): Omit<ToolDefinition, "handler">[] {
  return TOOLS.map(({ handler: _handler, ...rest }) => rest);
}

export function getTool(name: string): ToolDefinition | undefined {
  return registry.get(name);
}

export function executeTool(
  name: string,
  input: Record<string, unknown> = {},
): unknown {
  const tool = registry.get(name);
  if (!tool) throw new Error(`Cong cu khong ton tai: ${name}`);
  for (const [field, kind] of Object.entries(tool.inputSchema)) {
    if (kind === "string" && typeof input[field] !== "string") {
      throw new Error(`Cong cu ${name} thieu truong bat buoc: ${field}`);
    }
  }
  return tool.handler(input);
}
