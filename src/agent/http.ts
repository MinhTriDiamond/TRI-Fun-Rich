// Tien ich HTTP phia server dung chung: timeout, gioi han tan suat, loi ro rang.
// Moi client that (GitHub, Cloudflare, Supabase, Lovable, MCP, kien thuc) dung lop nay.
// Test tiem fetchFn gia, khong goi mang that.

export class ConnectorError extends Error {
  constructor(
    message: string,
    public code:
      | "disabled"
      | "missing_credential"
      | "approval_required"
      | "policy_denied"
      | "rate_limited"
      | "timeout"
      | "http_error"
      | "invalid_response"
      | "not_allowlisted",
    public status?: number,
  ) {
    super(message);
    this.name = "ConnectorError";
  }
}

export type FetchFn = typeof fetch;

export async function fetchWithTimeout(
  fetchFn: FetchFn,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ConnectorError(
        `Het thoi gian cho sau ${timeoutMs}ms: ${url}`,
        "timeout",
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Gioi han tan suat cua so co dinh theo khoa (tai khoan, IP, dich vu).
// Ban trong bo nho cho mot tien trinh; khi chay nhieu may can thay bang kho chung.
export class RateLimiter {
  private hits = new Map<string, { windowStart: number; count: number }>();
  constructor(
    private maxPerWindow: number,
    private windowMs: number,
    private now: () => number = () => Date.now(),
  ) {}

  check(key: string): { allowed: boolean; retryAfterMs: number } {
    const t = this.now();
    const entry = this.hits.get(key);
    if (!entry || t - entry.windowStart >= this.windowMs) {
      this.hits.set(key, { windowStart: t, count: 1 });
      return { allowed: true, retryAfterMs: 0 };
    }
    if (entry.count >= this.maxPerWindow) {
      return {
        allowed: false,
        retryAfterMs: this.windowMs - (t - entry.windowStart),
      };
    }
    entry.count += 1;
    return { allowed: true, retryAfterMs: 0 };
  }
}

export interface AuditSinkEvent {
  connector: string;
  action: string;
  verdict: string;
  detail: string;
  atUtc: string;
}
export type AuditSink = (event: AuditSinkEvent) => void | Promise<void>;
