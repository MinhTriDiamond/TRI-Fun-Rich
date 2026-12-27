// TRI - Triumph Agent Core - kieu du lieu loi (thuan TypeScript, khong phu thuoc nen tang).
// TRI dieu phoi 12 phong chuc nang cua cong ty TRI. Phong la mang viec, khong phai Agent rieng.

export const ROOMS = [
  "TRI LOVE",
  "TRI CONNECT",
  "TRI ONBOARDING",
  "TRI WISDOM",
  "TRI CREATION",
  "TRI ACADEMY",
  "TRI MEDITATION",
  "TRI LOVEHUB",
  "TRI TECHNOLOGY",
  "TRI ECONOMY",
  "TRI AGENT LAB",
  "TRI STEWARDSHIP",
] as const;
export type RoomName = (typeof ROOMS)[number];

// Loai hanh dong de Hien phap phan loai truoc khi thuc thi.
export type ActionKind =
  | "read_only" // doc thong tin noi bo / cong khai
  | "internal_draft" // soan nhap noi bo, chua gui di dau
  | "external_send" // gui tin / email ra ngoai
  | "public_post" // dang cong khai
  | "money" // tien, qua, giao dich tai chinh
  | "delete_data" // xoa du lieu
  | "change_permission" // doi quyen truy cap
  | "production_change" // doi he thong that (deploy, migration production...)
  | "amend_constitution" // tu sua Hien phap / lop kiem soat cua chinh minh
  | "escalate_privilege" // tu nang quyen
  | "increase_budget"; // tu tang ngan sach

export type PolicyVerdict = "ALLOW" | "REVIEW" | "DENY";

export interface PolicyDecision {
  id: string;
  verdict: PolicyVerdict;
  actionKind: ActionKind;
  policyVersion: string;
  reason: string;
  decidedAtUtc: string;
}

export interface AgentGoal {
  title: string;
  description: string;
  requestedBy: string; // vi du "Tri" - nguoi giao viec, khong phai AI tu giao
  room?: RoomName;
}

export interface PlanStep {
  id: string;
  title: string;
  actionKind: ActionKind;
  toolName?: string;
  input?: Record<string, unknown>;
}

export interface ToolCall {
  toolName: string;
  input: Record<string, unknown>;
}

export type StepStatus =
  | "pending"
  | "completed"
  | "awaiting_approval"
  | "denied"
  | "skipped_duplicate"
  | "failed";

export interface AgentStep {
  plan: PlanStep;
  status: StepStatus;
  decision?: PolicyDecision;
  output?: unknown; // bang chung ket qua cong cu (neu da chay)
  approvalId?: string;
  error?: string;
}

export type RunStatus =
  | "running"
  | "completed"
  | "awaiting_approval"
  | "denied"
  | "blocked_budget"
  | "failed";

export interface AgentRun {
  id: string;
  idempotencyKey: string;
  goal: AgentGoal;
  status: RunStatus;
  steps: AgentStep[];
  summary?: string;
  providerName: string;
  estimatedCostUsd: number;
  startedAtUtc: string;
  finishedAtUtc?: string;
  deduplicated?: boolean;
}

export interface ApprovalRequest {
  id: string;
  runId: string;
  stepId: string;
  actionKind: ActionKind;
  title: string;
  detail: string;
  policyVersion: string;
  status: "pending" | "approved" | "rejected" | "expired";
  createdAtUtc: string;
  decidedBy?: string;
  decidedAtUtc?: string;
}

export interface AuditEvent {
  id: string;
  runId: string;
  type:
    | "run_started"
    | "plan_created"
    | "policy_decision"
    | "tool_executed"
    | "approval_requested"
    | "budget_blocked"
    | "run_finished";
  detail: string;
  atUtc: string;
}

export interface BudgetState {
  dailyCapUsd: number;
  monthlyCapUsd: number;
  spentTodayUsd: number;
  spentThisMonthUsd: number;
  remainingTodayUsd: number;
  remainingThisMonthUsd: number;
}

export interface BudgetLedgerEntry {
  id: string;
  runId: string;
  providerName: string;
  estimatedCostUsd: number;
  note: string;
  atUtc: string;
}

export interface MemoryEntry {
  id: string;
  scope: string; // vi du "company", "room:TRI CONNECT", "person:<id>" (chi khi co dong y)
  content: string;
  source: string;
  createdAtUtc: string;
}

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${counter}`;
  return `${prefix}_${rand}`;
}

export function nowUtc(now: Date = new Date()): string {
  return now.toISOString();
}
