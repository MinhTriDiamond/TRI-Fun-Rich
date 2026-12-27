// Model Gateway: cua duy nhat goi LLM API, chi chay phia server.
// Khoa API chi nam trong bien moi truong bi mat cua Cloudflare, khong bao gio o frontend,
// khong ghi vao code, chat hay tai lieu. Hom nay dung MockProvider de test khong can khoa that.

export interface ModelRequest {
  system: string;
  prompt: string;
  maxOutputTokens?: number;
}

export interface ModelResponse {
  text: string;
  providerName: string;
  inputTokens: number;
  outputTokens: number;
}

export interface ModelProvider {
  name: string;
  isPaid: boolean;
  complete(req: ModelRequest): Promise<ModelResponse>;
}

function approxTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

// Mock xac dinh (deterministic): tra ke hoach JSON co dinh theo tu khoa trong muc tieu.
// Muc tieu co y gui ra ngoai -> ke hoach chua buoc external_send de policy bat REVIEW.
export class MockProvider implements ModelProvider {
  name = "mock";
  isPaid = false;
  async complete(req: ModelRequest): Promise<ModelResponse> {
    const p = req.prompt.toLowerCase();
    const wantsSend =
      p.includes("gui tin") || p.includes("gửi") || p.includes("send message");
    const steps = wantsSend
      ? [
          {
            id: "step-1",
            title: "Soan nhap tin nhan gioi thieu",
            actionKind: "internal_draft",
            toolName: "draft_message",
            input: { topic: "Gioi thieu FUN Ecosystem" },
          },
          {
            id: "step-2",
            title: "Gui tin nhan ra ngoai",
            actionKind: "external_send",
            input: {},
          },
        ]
      : [
          {
            id: "step-1",
            title: "Doc trang thai cong ty",
            actionKind: "read_only",
            toolName: "get_company_status",
            input: {},
          },
          {
            id: "step-2",
            title: "Liet ke 12 phong chuc nang",
            actionKind: "read_only",
            toolName: "list_rooms",
            input: {},
          },
        ];
    const text = JSON.stringify({ steps });
    return {
      text,
      providerName: this.name,
      inputTokens: approxTokens(req.system + req.prompt),
      outputTokens: approxTokens(text),
    };
  }
}

export interface GeminiConfig {
  apiKey: string; // chi truyen tu bien moi truong bi mat phia server
  model?: string;
  timeoutMs?: number;
  maxOutputTokensCap?: number;
  fetchFn?: typeof fetch; // cho phep tiem khi test, mac dinh fetch toan cuc
}

// GeminiProvider: chi viet ma, khong chua khoa that, test khong goi mang.
export class GeminiProvider implements ModelProvider {
  name = "gemini";
  isPaid = true;
  constructor(private config: GeminiConfig) {
    if (!config.apiKey) throw new Error("Thieu khoa API Gemini phia server.");
  }
  async complete(req: ModelRequest): Promise<ModelResponse> {
    const model = this.config.model || "gemini-2.5-flash-lite";
    const timeoutMs = this.config.timeoutMs ?? 30_000;
    const cap = this.config.maxOutputTokensCap ?? 2048;
    const maxOutputTokens = Math.min(req.maxOutputTokens ?? 1024, cap);
    const fetchFn = this.config.fetchFn ?? fetch;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetchFn(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-goog-api-key": this.config.apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: req.system }] },
            contents: [{ role: "user", parts: [{ text: req.prompt }] }],
            generationConfig: { maxOutputTokens, temperature: 0.2 },
          }),
          signal: controller.signal,
        },
      );
      if (!res.ok) throw new Error(`Gemini API loi HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const text =
        data.candidates?.[0]?.content?.parts?.map((x) => x.text ?? "").join("") ??
        "";
      return {
        text,
        providerName: this.name,
        inputTokens: data.usageMetadata?.promptTokenCount ?? approxTokens(req.prompt),
        outputTokens:
          data.usageMetadata?.candidatesTokenCount ?? approxTokens(text),
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export interface ProviderEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  AGENT_DAILY_BUDGET_USD?: string;
  AGENT_MONTHLY_BUDGET_USD?: string;
}

// Chi dung provider tra phi khi CO khoa VA tran ngan sach > 0. Con lai dung mock an toan.
export function createProviderFromEnv(env: ProviderEnv): {
  provider: ModelProvider;
  mode: "mock" | "gemini";
  reason: string;
} {
  const daily = Number(env.AGENT_DAILY_BUDGET_USD ?? 0);
  const monthly = Number(env.AGENT_MONTHLY_BUDGET_USD ?? 0);
  if (env.GEMINI_API_KEY && daily > 0 && monthly > 0) {
    return {
      provider: new GeminiProvider({
        apiKey: env.GEMINI_API_KEY,
        model: env.GEMINI_MODEL,
      }),
      mode: "gemini",
      reason: "Da co khoa phia server va tran ngan sach duong.",
    };
  }
  return {
    provider: new MockProvider(),
    mode: "mock",
    reason: !env.GEMINI_API_KEY
      ? "Chua cau hinh khoa API, dung mock."
      : "Tran ngan sach dang la 0, dung mock va chan API tra phi.",
  };
}
