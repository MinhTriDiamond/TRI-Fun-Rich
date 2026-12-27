// Tran ngan sach cung cho API tra phi. Mac dinh 0 = chan moi loi goi tra phi.
// Uoc tinh chi phi TRUOC khi goi, ghi ledger, vuot tran thi dung an toan.
// Mock provider co chi phi 0 nen van chay duoc khi tran = 0.

import {
  newId,
  nowUtc,
  type BudgetLedgerEntry,
  type BudgetState,
} from "./types.ts";

export interface BudgetConfig {
  dailyCapUsd: number;
  monthlyCapUsd: number;
}

export const DEFAULT_BUDGET: BudgetConfig = { dailyCapUsd: 0, monthlyCapUsd: 0 };

export interface Pricing {
  inputUsdPerMillionTokens: number;
  outputUsdPerMillionTokens: number;
}

export function estimateCostUsd(
  inputTokens: number,
  outputTokens: number,
  pricing: Pricing,
): number {
  return (
    (inputTokens / 1_000_000) * pricing.inputUsdPerMillionTokens +
    (outputTokens / 1_000_000) * pricing.outputUsdPerMillionTokens
  );
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function monthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

export class BudgetGuard {
  readonly ledger: BudgetLedgerEntry[] = [];
  constructor(private config: BudgetConfig = DEFAULT_BUDGET) {}

  state(now: Date = new Date()): BudgetState {
    let spentTodayUsd = 0;
    let spentThisMonthUsd = 0;
    for (const e of this.ledger) {
      const at = new Date(e.atUtc);
      if (dayKey(at) === dayKey(now)) spentTodayUsd += e.estimatedCostUsd;
      if (monthKey(at) === monthKey(now)) spentThisMonthUsd += e.estimatedCostUsd;
    }
    return {
      dailyCapUsd: this.config.dailyCapUsd,
      monthlyCapUsd: this.config.monthlyCapUsd,
      spentTodayUsd,
      spentThisMonthUsd,
      remainingTodayUsd: Math.max(0, this.config.dailyCapUsd - spentTodayUsd),
      remainingThisMonthUsd: Math.max(
        0,
        this.config.monthlyCapUsd - spentThisMonthUsd,
      ),
    };
  }

  // Kiem tra truoc khi goi API tra phi. Chi phi 0 (mock) luon duoc phep.
  authorize(
    estimatedCostUsd: number,
    now: Date = new Date(),
  ): { allowed: boolean; reason: string } {
    if (estimatedCostUsd <= 0) {
      return { allowed: true, reason: "Chi phi 0 (mock), khong dung ngan sach." };
    }
    const s = this.state(now);
    if (this.config.dailyCapUsd <= 0 || this.config.monthlyCapUsd <= 0) {
      return {
        allowed: false,
        reason: "Tran ngan sach dang la 0, chan moi loi goi API tra phi.",
      };
    }
    if (estimatedCostUsd > s.remainingTodayUsd) {
      return { allowed: false, reason: "Vuot tran ngan sach ngay, dung an toan." };
    }
    if (estimatedCostUsd > s.remainingThisMonthUsd) {
      return { allowed: false, reason: "Vuot tran ngan sach thang, dung an toan." };
    }
    return { allowed: true, reason: "Trong tran ngan sach ngay va thang." };
  }

  record(
    runId: string,
    providerName: string,
    estimatedCostUsd: number,
    note: string,
    now: Date = new Date(),
  ): BudgetLedgerEntry {
    const entry: BudgetLedgerEntry = {
      id: newId("ledger"),
      runId,
      providerName,
      estimatedCostUsd,
      note,
      atUtc: nowUtc(now),
    };
    this.ledger.push(entry);
    return entry;
  }
}
