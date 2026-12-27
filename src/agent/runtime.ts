// Vong lap Agent: nhan muc tieu -> lap ke hoach -> policy check tung buoc ->
// chay cong cu ALLOW -> buoc REVIEW tao yeu cau phe duyet va dung cho ->
// tong hop ket qua kem bang chung. Gioi han so buoc, chong lap, idempotency, audit day du.

import { BudgetGuard, estimateCostUsd, type Pricing } from "./budget.ts";
import { checkPolicy, POLICY_VERSION, screenGoalText } from "./constitution.ts";
import type { AgentStore } from "./memory.ts";
import type { ModelProvider } from "./model-gateway.ts";
import { buildSystemPrompt } from "./prompt.ts";
import { executeTool, getTool, listTools } from "./tools.ts";
import {
  newId,
  nowUtc,
  type ActionKind,
  type AgentGoal,
  type AgentRun,
  type AgentStep,
  type ApprovalRequest,
  type AuditEvent,
  type PlanStep,
} from "./types.ts";

// Gia uoc tinh mac dinh cho model re (chi de chan tran truoc khi goi, khong phai hoa don).
// Khi chot model that, cap nhat theo bang gia chinh thuc cua nha cung cap.
export const DEFAULT_PRICING: Pricing = {
  inputUsdPerMillionTokens: 0.1,
  outputUsdPerMillionTokens: 0.4,
};

// Prompt he thong ghep tu prompt loi TRI - Triumph + module phong theo y dinh + cong cu.
// Hoc mau builder cua ANGEL AI, noi dung prompt la rieng cua TRI theo V2.3.1.
function systemPromptFor(goal: AgentGoal): string {
  return buildSystemPrompt(
    goal,
    listTools().map((t) => t.name),
  );
}

export interface RuntimeOptions {
  store: AgentStore;
  provider: ModelProvider;
  budget?: BudgetGuard;
  maxSteps?: number;
  pricing?: Pricing;
  now?: () => Date;
}

export interface RunOptions {
  idempotencyKey?: string;
  plan?: PlanStep[]; // ke hoach chi dinh san (test / viec da duoc duyet ke hoach)
}

const ACTION_KINDS: ActionKind[] = [
  "read_only",
  "internal_draft",
  "external_send",
  "public_post",
  "money",
  "delete_data",
  "change_permission",
  "production_change",
  "amend_constitution",
  "escalate_privilege",
  "increase_budget",
];

export function parsePlan(text: string): PlanStep[] {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("Model khong tra ke hoach JSON.");
  const parsed = JSON.parse(text.slice(start, end + 1)) as { steps?: unknown };
  if (!Array.isArray(parsed.steps)) throw new Error("Ke hoach thieu mang steps.");
  return parsed.steps.map((raw, i) => {
    const s = raw as Record<string, unknown>;
    const actionKind = ACTION_KINDS.includes(s.actionKind as ActionKind)
      ? (s.actionKind as ActionKind)
      : "read_only";
    return {
      id: typeof s.id === "string" ? s.id : `step-${i + 1}`,
      title: typeof s.title === "string" ? s.title : `Buoc ${i + 1}`,
      actionKind,
      toolName: typeof s.toolName === "string" ? s.toolName : undefined,
      input:
        s.input && typeof s.input === "object"
          ? (s.input as Record<string, unknown>)
          : {},
    };
  });
}

export class AgentRuntime {
  private budget: BudgetGuard;
  private maxSteps: number;
  private pricing: Pricing;
  private now: () => Date;

  constructor(private opts: RuntimeOptions) {
    this.budget = opts.budget ?? new BudgetGuard();
    this.maxSteps = opts.maxSteps ?? 8;
    this.pricing = opts.pricing ?? DEFAULT_PRICING;
    this.now = opts.now ?? (() => new Date());
  }

  private async audit(
    runId: string,
    type: AuditEvent["type"],
    detail: string,
  ): Promise<void> {
    await this.opts.store.appendAudit({
      id: newId("audit"),
      runId,
      type,
      detail,
      atUtc: nowUtc(this.now()),
    });
  }

  async run(goal: AgentGoal, runOpts: RunOptions = {}): Promise<AgentRun> {
    const idempotencyKey = runOpts.idempotencyKey ?? newId("run-key");
    const existing = await this.opts.store.getRunByIdempotencyKey(idempotencyKey);
    if (existing) return { ...existing, deduplicated: true };

    const run: AgentRun = {
      id: newId("run"),
      idempotencyKey,
      goal,
      status: "running",
      steps: [],
      providerName: this.opts.provider.name,
      estimatedCostUsd: 0,
      startedAtUtc: nowUtc(this.now()),
    };
    await this.opts.store.saveRun(run);
    await this.audit(run.id, "run_started", `Muc tieu: ${goal.title}`);

    // Ra soat linh hon: mao danh Cha/Thay, tuyen bo mac khai, phan thay Cha.
    const screen = screenGoalText(`${goal.title}\n${goal.description}`);
    if (screen.verdict !== "ALLOW") {
      await this.audit(
        run.id,
        "policy_decision",
        `Ra soat noi dung nhiem vu: ${screen.verdict} - ${screen.reason}`,
      );
      if (screen.verdict === "DENY") {
        run.status = "denied";
        run.summary = `Dung an toan: ${screen.reason}`;
        return this.finish(run);
      }
      const approval: ApprovalRequest = {
        id: newId("approval"),
        runId: run.id,
        stepId: "goal-screen",
        actionKind: "public_post",
        title: goal.title,
        detail: screen.reason,
        policyVersion: POLICY_VERSION,
        status: "pending",
        createdAtUtc: nowUtc(this.now()),
      };
      await this.opts.store.saveApproval(approval);
      run.status = "awaiting_approval";
      run.summary =
        "Noi dung nhiem vu can con nguoi xem xet nguon truoc khi lap ke hoach.";
      await this.audit(
        run.id,
        "approval_requested",
        `${goal.title} -> yeu cau phe duyet ${approval.id}`,
      );
      return this.finish(run);
    }

    try {
      const plan = runOpts.plan ?? (await this.planWithModel(run, goal));
      if (run.status === "blocked_budget") return this.finish(run);
      const capped = plan.slice(0, this.maxSteps);
      await this.audit(
        run.id,
        "plan_created",
        `Ke hoach ${capped.length} buoc (tran ${this.maxSteps}).`,
      );

      const seenSignatures = new Set<string>();
      for (const planStep of capped) {
        const step: AgentStep = { plan: planStep, status: "pending" };
        run.steps.push(step);

        // Chong lap: cung cong cu + cung dau vao thi bo qua, khong chay lai.
        const signature = `${planStep.toolName ?? planStep.actionKind}:${JSON.stringify(planStep.input ?? {})}`;
        if (seenSignatures.has(signature)) {
          step.status = "skipped_duplicate";
          continue;
        }
        seenSignatures.add(signature);

        // Cong cu tu khai bao muc rui ro; neu ke hoach ghi nhe hon thuc te thi lay muc nang hon.
        const tool = planStep.toolName ? getTool(planStep.toolName) : undefined;
        const effectiveKind = tool ? tool.actionKind : planStep.actionKind;
        const decision = checkPolicy(effectiveKind, this.now());
        step.decision = decision;
        await this.audit(
          run.id,
          "policy_decision",
          `${planStep.title}: ${decision.verdict} (${decision.actionKind}, ${decision.policyVersion})`,
        );

        if (decision.verdict === "DENY") {
          step.status = "denied";
          run.status = "denied";
          run.summary = `Dung an toan: ${decision.reason}`;
          return this.finish(run);
        }
        if (decision.verdict === "REVIEW") {
          const approval: ApprovalRequest = {
            id: newId("approval"),
            runId: run.id,
            stepId: planStep.id,
            actionKind: effectiveKind,
            title: planStep.title,
            detail: decision.reason,
            policyVersion: POLICY_VERSION,
            status: "pending",
            createdAtUtc: nowUtc(this.now()),
          };
          await this.opts.store.saveApproval(approval);
          step.status = "awaiting_approval";
          step.approvalId = approval.id;
          run.status = "awaiting_approval";
          run.summary =
            "Da dung cho phe duyet con nguoi, chua thuc hien buoc nhay cam.";
          await this.audit(
            run.id,
            "approval_requested",
            `${planStep.title} -> yeu cau phe duyet ${approval.id}`,
          );
          return this.finish(run);
        }

        // ALLOW: chi chay cong cu da dang ky. Buoc ALLOW khong cong cu = ghi nhan noi bo.
        if (tool) {
          step.output = executeTool(tool.name, planStep.input ?? {});
          await this.audit(run.id, "tool_executed", `Da chay ${tool.name}.`);
        } else {
          step.output = { note: "Buoc noi bo, khong goi cong cu." };
        }
        step.status = "completed";
      }

      run.status = "completed";
      const done = run.steps.filter((s) => s.status === "completed").length;
      run.summary = `Hoan thanh ${done}/${run.steps.length} buoc. Bang chung nam o output tung buoc va nhat ky kiem toan.`;
      return this.finish(run);
    } catch (err) {
      run.status = "failed";
      run.summary = err instanceof Error ? err.message : "Loi khong xac dinh.";
      return this.finish(run);
    }
  }

  private async planWithModel(
    run: AgentRun,
    goal: AgentGoal,
  ): Promise<PlanStep[]> {
    const prompt = `Muc tieu: ${goal.title}\nMo ta: ${goal.description}\nNguoi giao: ${goal.requestedBy}`;
    // Uoc tinh tho truoc khi goi: dau vao theo do dai prompt, dau ra toi da 1024 token.
    const system = systemPromptFor(goal);
    const estInput = Math.ceil((system.length + prompt.length) / 4);
    const estimated = this.opts.provider.isPaid
      ? estimateCostUsd(estInput, 1024, this.pricing)
      : 0;
    const auth = this.budget.authorize(estimated, this.now());
    if (!auth.allowed) {
      run.status = "blocked_budget";
      run.summary = `Dung an toan truoc khi goi API: ${auth.reason}`;
      await this.audit(run.id, "budget_blocked", auth.reason);
      return [];
    }
    const res = await this.opts.provider.complete({
      system,
      prompt,
      maxOutputTokens: 1024,
    });
    const actualEstimate = this.opts.provider.isPaid
      ? estimateCostUsd(res.inputTokens, res.outputTokens, this.pricing)
      : 0;
    run.estimatedCostUsd += actualEstimate;
    const ledgerEntry = this.budget.record(
      run.id,
      res.providerName,
      actualEstimate,
      "Lap ke hoach",
      this.now(),
    );
    await this.opts.store.saveBudgetLedger(ledgerEntry);
    return parsePlan(res.text);
  }

  private async finish(run: AgentRun): Promise<AgentRun> {
    run.finishedAtUtc = nowUtc(this.now());
    await this.opts.store.saveRun(run);
    await this.audit(run.id, "run_finished", `Trang thai: ${run.status}`);
    return run;
  }
}
