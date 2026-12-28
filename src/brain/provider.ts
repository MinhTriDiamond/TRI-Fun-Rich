// TRI Brain provider contract - Layer 2A Integration (28/12/2026).
// One contract for simulation provider (tests, budget 0) and the future
// approved real provider. System Instructions are loaded server-side
// and are part of every provider request; users can never supply them.

export interface ProviderUsage {
  inputTokens: number;
  cachedInputTokens?: number;
  outputTokens: number;
  billableTokens: number;
  providerRequestId: string;
  finishReason: string;
  settlement: "SETTLED" | "PENDING_RECONCILIATION";
}

export type ProviderEvent =
  | { type: "delta"; text: string }
  | { type: "usage"; usage: ProviderUsage };

export interface ProviderRequest {
  requestId: string;
  provider: string;
  model: string;
  systemInstructions: string;
  systemInstructionsVersion: string;
  systemInstructionsSha256: string;
  userMessage: string;
  context: string;
  maxInputTokens: number;
  maxOutputTokens: number;
  signal?: AbortSignal;
}

export interface IntegratedProviderAdapter {
  name: string;
  model: string;
  streamEvents(request: ProviderRequest): AsyncGenerator<ProviderEvent>;
}

export const PILOT_MAX_INPUT_TOKENS = 8000;
export const PILOT_MAX_OUTPUT_TOKENS = 2000;

export function validTokenLimit(
  value: number,
  pilotMax: number,
): boolean {
  return Number.isInteger(value) && value > 0 && value <= pilotMax;
}

// Conservative token estimate, deliberately over-counting Vietnamese
// diacritics. UTF-8 bytes/2 dominates for Vietnamese (most syllables
// are 2-3 bytes and often 1 token), code points and words guard the
// other shapes. This is an upper-bound style estimate for reserving
// budget, never a billing source; billing uses provider usage only.
export function estimateTokensConservative(text: string): number {
  if (!text) return 0;
  const bytes = new TextEncoder().encode(text).length;
  const codePoints = [...text].length;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.ceil(
    Math.max(bytes / 2, codePoints * 0.8, words * 2) + 16,
  );
}

export function estimateProviderInputTokens(input: {
  systemInstructions: string;
  context: string;
  userMessage: string;
}): number {
  // Per-message framing overhead for system/context/user roles.
  return (
    estimateTokensConservative(input.systemInstructions) +
    estimateTokensConservative(input.context) +
    estimateTokensConservative(input.userMessage) +
    48
  );
}

export function validUsage(usage: ProviderUsage | undefined): usage is ProviderUsage {
  if (!usage) return false;
  const ints = [usage.inputTokens, usage.outputTokens, usage.billableTokens];
  if (!ints.every((n) => Number.isInteger(n) && n >= 0)) return false;
  if (usage.cachedInputTokens !== undefined &&
      (!Number.isInteger(usage.cachedInputTokens) ||
       usage.cachedInputTokens < 0 ||
       usage.cachedInputTokens > usage.inputTokens)) return false;
  if (usage.billableTokens < usage.inputTokens + usage.outputTokens) return false;
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(usage.providerRequestId)) return false;
  if (!/^[a-z][a-z0-9_-]{0,63}$/.test(usage.finishReason)) return false;
  return usage.settlement === "SETTLED" ||
    usage.settlement === "PENDING_RECONCILIATION";
}

// Simulation provider for end-to-end integration tests. Budget 0, no network,
// clearly labelled in its reply. It proves the unified execution path
// including System Instructions delivery and usage settlement.
export function createSimulationProvider(options: {
  chunks?: string[];
  usage?: ProviderUsage | null;
  onRequest?: (request: ProviderRequest) => void;
  delayMs?: number;
} = {}): IntegratedProviderAdapter {
  return {
    name: "simulation",
    model: "simulation",
    async *streamEvents(request: ProviderRequest) {
      options.onRequest?.(request);
      const chunks = options.chunks ?? [
        "[SIMULATION - Mô phỏng kiểm thử tích hợp Layer 2A, không phải TRI thật] ",
        "Đường thực thi thống nhất đã nhận System Instructions phía máy chủ.",
      ];
      for (let i = 0; i < chunks.length; i++) {
        if (request.signal?.aborted) return;
        if (i > 0 && options.delayMs) {
          await new Promise((resolve) => setTimeout(resolve, options.delayMs));
        }
        if (request.signal?.aborted) return;
        yield { type: "delta", text: chunks[i] };
      }
      if (options.usage !== null) {
        yield {
          type: "usage",
          usage: options.usage ?? {
            inputTokens: estimateProviderInputTokens(request),
            outputTokens: estimateTokensConservative(chunks.join("")),
            billableTokens:
              estimateProviderInputTokens(request) +
              estimateTokensConservative(chunks.join("")),
            providerRequestId: `simulation-${request.requestId}`,
            finishReason: "stop",
            settlement: "SETTLED",
          },
        };
      }
    },
  };
}

// Legacy import alias; canonical display and IDs are Simulation.
export const createFakeProvider = createSimulationProvider;

// ANGEL AI provider for TRI Private Preview. The endpoint is fixed in
// code, the key comes only from a server secret, and TRI USD budget
// stays 0 because ANGEL AI quota is accounted separately by its key.
export const ANGEL_AI_CHAT_ENDPOINT =
  "https://ssjoetiitctqzapymtzl.supabase.co/functions/v1/angel-chat";

function angelAiText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const p = payload as Record<string, any>;
  const candidates = [
    p.content,
    p.message,
    p.text,
    p.response,
    p.answer,
    p.choices?.[0]?.message?.content,
    p.choices?.[0]?.text,
    p.data?.content,
    p.data?.message,
    p.data?.text,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }
  return "";
}

export function createAngelAiProvider(options: {
  apiKey?: string;
  fetchImpl?: typeof fetch;
} = {}): IntegratedProviderAdapter {
  return {
    name: "angel-ai",
    model: "angel-ai",
    async *streamEvents(request: ProviderRequest) {
      if (!options.apiKey) throw new Error("angel-ai-key-missing");
      const messages = [
        { role: "system", content: request.systemInstructions },
        ...(request.context.trim()
          ? [{ role: "user", content: `Ngữ cảnh được phép:\n${request.context}` }]
          : []),
        { role: "user", content: request.userMessage },
      ];
      let response: Response;
      try {
        response = await (options.fetchImpl ?? fetch)(ANGEL_AI_CHAT_ENDPOINT, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": options.apiKey,
          },
          body: JSON.stringify({ messages, useKnowledge: true, stream: false }),
          signal: request.signal,
        });
      } catch {
        throw new Error("angel-ai-request-failed");
      }
      if (!response.ok) {
        throw new Error(`angel-ai-http-${response.status}`);
      }
      const payload = await response.json().catch(() => null);
      const text = angelAiText(payload);
      if (!text) throw new Error("angel-ai-empty-response");
      yield { type: "delta", text };
      const inputTokens = estimateProviderInputTokens(request);
      const outputTokens = estimateTokensConservative(text);
      yield {
        type: "usage",
        usage: {
          inputTokens,
          outputTokens,
          billableTokens: inputTokens + outputTokens,
          providerRequestId: `angel-${request.requestId}`,
          finishReason: "stop",
          settlement: "SETTLED",
        },
      };
    },
  };
}
