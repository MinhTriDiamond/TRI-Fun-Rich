// Lop luu tru cua Agent Core. MVP dung bo nho trong tien trinh (in-memory) cho local/test.
// Giai doan sau thay bang Supabase (bang nhap o database/review/agent-core-draft.sql)
// ma khong doi runtime, vi runtime chi phu thuoc interface AgentStore nay.
// Luu y: in-memory mat khi khoi dong lai, khong dung cho production.

import type {
  AgentRun,
  ApprovalRequest,
  AuditEvent,
  BudgetLedgerEntry,
  MemoryEntry,
} from "./types.ts";

export interface AgentStore {
  saveRun(run: AgentRun): Promise<void>;
  getRun(id: string): Promise<AgentRun | undefined>;
  getRunByIdempotencyKey(key: string): Promise<AgentRun | undefined>;
  saveApproval(approval: ApprovalRequest): Promise<void>;
  listApprovals(status?: ApprovalRequest["status"]): Promise<ApprovalRequest[]>;
  saveMemory(entry: MemoryEntry): Promise<void>;
  listMemory(scope?: string): Promise<MemoryEntry[]>;
  appendAudit(event: AuditEvent): Promise<void>;
  listAudit(runId?: string): Promise<AuditEvent[]>;
  saveBudgetLedger(entry: BudgetLedgerEntry): Promise<void>;
  listBudgetLedger(): Promise<BudgetLedgerEntry[]>;
}

export class InMemoryStore implements AgentStore {
  private runs = new Map<string, AgentRun>();
  private byKey = new Map<string, string>();
  private approvals: ApprovalRequest[] = [];
  private memories: MemoryEntry[] = [];
  private audit: AuditEvent[] = [];
  private budgetLedger: BudgetLedgerEntry[] = [];

  async saveRun(run: AgentRun): Promise<void> {
    this.runs.set(run.id, run);
    this.byKey.set(run.idempotencyKey, run.id);
  }
  async getRun(id: string): Promise<AgentRun | undefined> {
    return this.runs.get(id);
  }
  async getRunByIdempotencyKey(key: string): Promise<AgentRun | undefined> {
    const id = this.byKey.get(key);
    return id ? this.runs.get(id) : undefined;
  }
  async saveApproval(approval: ApprovalRequest): Promise<void> {
    this.approvals.push(approval);
  }
  async listApprovals(
    status?: ApprovalRequest["status"],
  ): Promise<ApprovalRequest[]> {
    return status
      ? this.approvals.filter((a) => a.status === status)
      : [...this.approvals];
  }
  async saveMemory(entry: MemoryEntry): Promise<void> {
    this.memories.push(entry);
  }
  async listMemory(scope?: string): Promise<MemoryEntry[]> {
    return scope
      ? this.memories.filter((m) => m.scope === scope)
      : [...this.memories];
  }
  async appendAudit(event: AuditEvent): Promise<void> {
    this.audit.push(event);
  }
  async listAudit(runId?: string): Promise<AuditEvent[]> {
    return runId ? this.audit.filter((e) => e.runId === runId) : [...this.audit];
  }
  async saveBudgetLedger(entry: BudgetLedgerEntry): Promise<void> {
    this.budgetLedger.push(entry);
  }
  async listBudgetLedger(): Promise<BudgetLedgerEntry[]> {
    return [...this.budgetLedger];
  }
}
