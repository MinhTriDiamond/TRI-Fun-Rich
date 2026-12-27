// Nen tang client ket noi dich vu ngoai cua TRI.
// Mac dinh TAT: chi chay khi Tri bat ro rang tung ket noi va cap khoa rieng.
// Doc trong pham vi = ALLOW. Tao nhanh/PR nhap/Preview = REVIEW, chi chay khi co
// ma phe duyet (approvalId) cua con nguoi. Hanh dong nhay cam (merge, deploy
// production, migration, xoa, doi DNS, doi quyen, publish) KHONG co duong thuc
// thi tu dong trong giai doan nay: client khong viet ham cho chung, goi toi se bi chan.

import { classifyConnectorAction, type ConnectorId } from "../connectors.ts";
import {
  ConnectorError,
  RateLimiter,
  fetchWithTimeout,
  type AuditSink,
  type FetchFn,
} from "../http.ts";
import { nowUtc } from "../types.ts";

export interface ConnectorClientConfig {
  enabled: boolean;
  apiKey?: string;
  timeoutMs?: number;
  fetchFn?: FetchFn;
  auditSink?: AuditSink;
  maxRequestsPerMinute?: number;
}

export abstract class BaseConnectorClient {
  abstract readonly connectorId: ConnectorId;
  readonly auditLog: {
    action: string;
    verdict: string;
    detail: string;
    atUtc: string;
  }[] = [];
  private limiter: RateLimiter;

  constructor(protected config: ConnectorClientConfig) {
    this.limiter = new RateLimiter(config.maxRequestsPerMinute ?? 30, 60_000);
  }

  get isEnabled(): boolean {
    return this.config.enabled && !!this.config.apiKey;
  }

  protected async audit(
    action: string,
    verdict: string,
    detail: string,
  ): Promise<void> {
    const event = {
      connector: this.connectorId,
      action,
      verdict,
      detail,
      atUtc: nowUtc(),
    };
    this.auditLog.push(event);
    await this.config.auditSink?.(event);
  }

  // Cong policy truoc moi hanh dong. Tra ve verdict; nem loi khi bi chan.
  protected async gate(
    actionName: string,
    approvalId?: string,
  ): Promise<string> {
    const { action, decision } = classifyConnectorAction(
      this.connectorId,
      actionName,
    );
    await this.audit(actionName, decision.verdict, decision.reason);
    if (!this.config.enabled) {
      throw new ConnectorError(
        `Ket noi ${this.connectorId} chua duoc Tri bat.`,
        "disabled",
      );
    }
    if (!this.config.apiKey) {
      throw new ConnectorError(
        `Thieu khoa rieng cua TRI cho ${this.connectorId} phia server.`,
        "missing_credential",
      );
    }
    if (!action || action.tier === "sensitive") {
      throw new ConnectorError(
        `Hanh dong ${actionName} nhay cam hoac chua khai bao: luon can Tri phe duyet rieng, khong co duong thuc thi tu dong.`,
        "approval_required",
      );
    }
    if (decision.verdict === "DENY") {
      throw new ConnectorError(decision.reason, "policy_denied");
    }
    if (decision.verdict === "REVIEW" && !approvalId) {
      throw new ConnectorError(
        `Hanh dong ${actionName} can phe duyet con nguoi truoc (approvalId).`,
        "approval_required",
      );
    }
    const rate = this.limiter.check(this.connectorId);
    if (!rate.allowed) {
      throw new ConnectorError(
        `Vuot gioi han tan suat ${this.connectorId}, thu lai sau ${rate.retryAfterMs}ms.`,
        "rate_limited",
      );
    }
    return decision.verdict;
  }

  protected async requestJson(
    url: string,
    init: RequestInit,
  ): Promise<unknown> {
    const res = await fetchWithTimeout(
      this.config.fetchFn ?? fetch,
      url,
      init,
      this.config.timeoutMs ?? 20_000,
    );
    if (!res.ok) {
      throw new ConnectorError(
        `${this.connectorId} API loi HTTP ${res.status}`,
        "http_error",
        res.status,
      );
    }
    const text = await res.text();
    try {
      return text ? (JSON.parse(text) as unknown) : null;
    } catch {
      throw new ConnectorError(
        `${this.connectorId} tra ve du lieu khong phai JSON.`,
        "invalid_response",
      );
    }
  }
}
