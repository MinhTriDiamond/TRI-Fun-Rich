// Tri nho Supabase phia server: luu run/step/approval/memory/budget/audit qua REST.
// Khoa bi mat rieng cua TRI chi nam trong bien moi truong server, khong o frontend.
// Mac dinh TAT: chi dung khi AGENT_SUPABASE_STORE_ENABLED=true va du URL + khoa.
// SQL nhap: database/review/agent-core-draft.sql (chua chay migration).

import { ConnectorError, fetchWithTimeout, type FetchFn } from "./http.ts";
import { InMemoryStore, type AgentStore } from "./memory.ts";
import type {
  AgentRun,
  AgentStep,
  ApprovalRequest,
  AuditEvent,
  BudgetLedgerEntry,
  MemoryEntry,
} from "./types.ts";

export interface SupabaseStoreConfig {
  url: string;
  serviceRoleKey: string;
  fetchFn?: FetchFn;
  timeoutMs?: number;
}

export class SupabaseStore implements AgentStore {
  private fetchFn: FetchFn;
  private timeoutMs: number;
  constructor(private config: SupabaseStoreConfig) {
    if (!config.url || !config.serviceRoleKey) {
      throw new ConnectorError(
        "Thieu SUPABASE_URL hoac khoa bi mat phia server cho tri nho Supabase.",
        "missing_credential",
      );
    }
    this.fetchFn = config.fetchFn ?? fetch;
    this.timeoutMs = config.timeoutMs ?? 15_000;
  }

  private async rest(
    path: string,
    init: RequestInit = {},
  ): Promise<unknown> {
    const res = await fetchWithTimeout(
      this.fetchFn,
      `${this.config.url.replace(/\/$/, "")}/rest/v1/${path}`,
      {
        ...init,
        headers: {
          apikey: this.config.serviceRoleKey,
          authorization: `Bearer ${this.config.serviceRoleKey}`,
          "content-type": "application/json",
          ...(init.headers ?? {}),
        },
      },
      this.timeoutMs,
    );
    if (!res.ok) {
      throw new ConnectorError(
        `Supabase REST loi HTTP ${res.status} tai ${path.split("?")[0]}`,
        "http_error",
        res.status,
      );
    }
    const text = await res.text();
    return text ? (JSON.parse(text) as unknown) : null;
  }

  private async upsert(
    table: string,
    rows: Record<string, unknown>[],
    onConflict: string,
  ): Promise<void> {
    if (rows.length === 0) return;
    await this.rest(`${table}?on_conflict=${onConflict}`, {
      method: "POST",
      headers: { prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    });
  }

  async saveRun(run: AgentRun): Promise<void> {
    await this.upsert(
      "agent_runs",
      [
        {
          id: run.id,
          idempotency_key: run.idempotencyKey,
          goal_title: run.goal.title,
          goal_description: run.goal.description,
          requested_by: run.goal.requestedBy,
          room: run.goal.room ?? null,
          status: run.status,
          provider_name: run.providerName,
          estimated_cost_usd: run.estimatedCostUsd,
          summary: run.summary ?? null,
          started_at: run.startedAtUtc,
          finished_at: run.finishedAtUtc ?? null,
        },
      ],
      "id",
    );
    await this.upsert(
      "agent_steps",
      run.steps.map((s) => ({
        run_id: run.id,
        step_key: s.plan.id,
        title: s.plan.title,
        action_kind: s.plan.actionKind,
        tool_name: s.plan.toolName ?? null,
        input: s.plan.input ?? {},
        status: s.status,
        policy_decision_id: s.decision?.id ?? null,
        policy_verdict: s.decision?.verdict ?? null,
        policy_version: s.decision?.policyVersion ?? null,
        policy_reason: s.decision?.reason ?? null,
        approval_id: s.approvalId ?? null,
        output: s.output ?? null,
        error: s.error ?? null,
      })),
      "run_id,step_key",
    );
  }

  private rowToRun(
    row: Record<string, unknown>,
    stepRows: Record<string, unknown>[],
  ): AgentRun {
    const steps: AgentStep[] = stepRows.map((s) => ({
      plan: {
        id: String(s.step_key),
        title: String(s.title),
        actionKind: s.action_kind as AgentStep["plan"]["actionKind"],
        toolName: (s.tool_name as string) ?? undefined,
        input: (s.input as Record<string, unknown>) ?? {},
      },
      status: s.status as AgentStep["status"],
      decision: s.policy_verdict
        ? {
            id: String(s.policy_decision_id ?? ""),
            verdict: s.policy_verdict as "ALLOW" | "REVIEW" | "DENY",
            actionKind: s.action_kind as AgentStep["plan"]["actionKind"],
            policyVersion: String(s.policy_version ?? ""),
            reason: String(s.policy_reason ?? ""),
            decidedAtUtc: String(s.created_at ?? row.started_at),
          }
        : undefined,
      output: s.output ?? undefined,
      approvalId: (s.approval_id as string) ?? undefined,
      error: (s.error as string) ?? undefined,
    }));
    return {
      id: String(row.id),
      idempotencyKey: String(row.idempotency_key),
      goal: {
        title: String(row.goal_title),
        description: String(row.goal_description ?? ""),
        requestedBy: String(row.requested_by),
        room: (row.room as AgentRun["goal"]["room"]) ?? undefined,
      },
      status: row.status as AgentRun["status"],
      steps,
      summary: (row.summary as string) ?? undefined,
      providerName: String(row.provider_name),
      estimatedCostUsd: Number(row.estimated_cost_usd ?? 0),
      startedAtUtc: String(row.started_at),
      finishedAtUtc: (row.finished_at as string) ?? undefined,
    };
  }

  private async fetchRun(query: string): Promise<AgentRun | undefined> {
    const rows = (await this.rest(
      `agent_runs?${query}&limit=1`,
    )) as Record<string, unknown>[];
    if (!Array.isArray(rows) || rows.length === 0) return undefined;
    const stepRows = (await this.rest(
      `agent_steps?run_id=eq.${encodeURIComponent(String(rows[0].id))}&order=created_at.asc`,
    )) as Record<string, unknown>[];
    return this.rowToRun(rows[0], Array.isArray(stepRows) ? stepRows : []);
  }

  async getRun(id: string): Promise<AgentRun | undefined> {
    return this.fetchRun(`id=eq.${encodeURIComponent(id)}`);
  }
  async getRunByIdempotencyKey(
    key: string,
  ): Promise<AgentRun | undefined> {
    return this.fetchRun(`idempotency_key=eq.${encodeURIComponent(key)}`);
  }

  async saveApproval(a: ApprovalRequest): Promise<void> {
    await this.upsert(
      "agent_approvals",
      [
        {
          id: a.id,
          run_id: a.runId,
          step_key: a.stepId,
          action_kind: a.actionKind,
          title: a.title,
          detail: a.detail,
          policy_version: a.policyVersion,
          status: a.status,
          decided_by: a.decidedBy ?? null,
          decided_at: a.decidedAtUtc ?? null,
          created_at: a.createdAtUtc,
        },
      ],
      "id",
    );
  }
  async listApprovals(
    status?: ApprovalRequest["status"],
  ): Promise<ApprovalRequest[]> {
    const q = status ? `?status=eq.${status}&order=created_at.asc` : "?order=created_at.asc";
    const rows = (await this.rest(`agent_approvals${q}`)) as Record<
      string,
      unknown
    >[];
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      id: String(r.id),
      runId: String(r.run_id),
      stepId: String(r.step_key),
      actionKind: r.action_kind as ApprovalRequest["actionKind"],
      title: String(r.title),
      detail: String(r.detail),
      policyVersion: String(r.policy_version),
      status: r.status as ApprovalRequest["status"],
      createdAtUtc: String(r.created_at),
      decidedBy: (r.decided_by as string) ?? undefined,
      decidedAtUtc: (r.decided_at as string) ?? undefined,
    }));
  }

  async saveMemory(entry: MemoryEntry): Promise<void> {
    await this.upsert(
      "agent_memory",
      [
        {
          id: entry.id,
          scope: entry.scope,
          content: entry.content,
          source: entry.source,
          created_at: entry.createdAtUtc,
        },
      ],
      "id",
    );
  }
  async listMemory(scope?: string): Promise<MemoryEntry[]> {
    const q = scope
      ? `?scope=eq.${encodeURIComponent(scope)}&order=created_at.asc`
      : "?order=created_at.asc";
    const rows = (await this.rest(`agent_memory${q}`)) as Record<
      string,
      unknown
    >[];
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      id: String(r.id),
      scope: String(r.scope),
      content: String(r.content),
      source: String(r.source),
      createdAtUtc: String(r.created_at),
    }));
  }

  async appendAudit(event: AuditEvent): Promise<void> {
    await this.upsert(
      "agent_audit_events",
      [
        {
          id: event.id,
          run_id: event.runId,
          event_type: event.type,
          detail: event.detail,
          created_at: event.atUtc,
        },
      ],
      "id",
    );
  }
  async listAudit(runId?: string): Promise<AuditEvent[]> {
    const q = runId
      ? `?run_id=eq.${encodeURIComponent(runId)}&order=created_at.asc`
      : "?order=created_at.asc";
    const rows = (await this.rest(`agent_audit_events${q}`)) as Record<
      string,
      unknown
    >[];
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      id: String(r.id),
      runId: String(r.run_id),
      type: r.event_type as AuditEvent["type"],
      detail: String(r.detail),
      atUtc: String(r.created_at),
    }));
  }

  async saveBudgetLedger(entry: BudgetLedgerEntry): Promise<void> {
    await this.upsert(
      "agent_budget_ledger",
      [
        {
          id: entry.id,
          run_id: entry.runId,
          provider_name: entry.providerName,
          estimated_cost_usd: entry.estimatedCostUsd,
          note: entry.note,
          created_at: entry.atUtc,
        },
      ],
      "id",
    );
  }
  async listBudgetLedger(): Promise<BudgetLedgerEntry[]> {
    const rows = (await this.rest(
      "agent_budget_ledger?order=created_at.asc",
    )) as Record<string, unknown>[];
    return (Array.isArray(rows) ? rows : []).map((r) => ({
      id: String(r.id),
      runId: String(r.run_id ?? ""),
      providerName: String(r.provider_name),
      estimatedCostUsd: Number(r.estimated_cost_usd ?? 0),
      note: String(r.note ?? ""),
      atUtc: String(r.created_at),
    }));
  }
}

export interface StoreEnv {
  SUPABASE_URL?: string;
  LUMIEL_SUPABASE_SERVICE_ROLE_KEY?: string;
  AGENT_SUPABASE_STORE_ENABLED?: string;
}

// Chi dung Supabase khi Tri bat ro rang va du cau hinh. Con lai in-memory an toan.
export function createStoreFromEnv(
  env: StoreEnv,
  fetchFn?: FetchFn,
): { store: AgentStore; mode: "supabase" | "in-memory"; reason: string } {
  if (
    env.AGENT_SUPABASE_STORE_ENABLED === "true" &&
    env.SUPABASE_URL &&
    env.LUMIEL_SUPABASE_SERVICE_ROLE_KEY
  ) {
    return {
      store: new SupabaseStore({
        url: env.SUPABASE_URL,
        serviceRoleKey: env.LUMIEL_SUPABASE_SERVICE_ROLE_KEY,
        fetchFn,
      }),
      mode: "supabase",
      reason: "Da bat tri nho Supabase phia server.",
    };
  }
  return {
    store: new InMemoryStore(),
    mode: "in-memory",
    reason:
      env.AGENT_SUPABASE_STORE_ENABLED !== "true"
        ? "Tri nho Supabase chua duoc bat (AGENT_SUPABASE_STORE_ENABLED), dung bo nho tam."
        : "Thieu SUPABASE_URL hoac khoa bi mat phia server, dung bo nho tam.",
  };
}
