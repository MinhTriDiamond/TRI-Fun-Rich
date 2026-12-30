// TRI Model Router (Tri approved 30/12/2026).
// Deterministic rules only: no classifier model call, no extra quota,
// no automatic fallback or retry. Admin control and capability facts
// still decide whether the selected route may run.

export type TriRouteSource =
  | "angel-ai"
  | "google-gemini"
  | "openai"
  | "meta-model-api";

export interface TriRoutingDecision {
  mode: "auto" | "manual" | "identity";
  provider: TriRouteSource | "tri-identity";
  model: string;
  label: string;
  reasonCode: string;
  reasonVi: string;
}

const ROUTES: Record<TriRouteSource, Omit<TriRoutingDecision, "mode" | "reasonCode" | "reasonVi">> = {
  "angel-ai": { provider: "angel-ai", model: "angel-ai", label: "ANGEL AI" },
  "google-gemini": {
    provider: "google-gemini",
    model: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
  },
  openai: { provider: "openai", model: "gpt-6-luna", label: "GPT-6 Luna" },
  "meta-model-api": {
    provider: "meta-model-api",
    model: "muse-ember-1.1",
    label: "Muse Ember 1.1",
  },
};

export const TRI_MANUAL_MODEL_SELECTIONS: Record<string, TriRouteSource> = {
  "angel-ai": "angel-ai",
  "google-gemini": "google-gemini",
  gemini: "google-gemini",
  "gemini-3.5-flash-lite": "google-gemini",
  openai: "openai",
  "gpt-6-luna": "openai",
  muse: "meta-model-api",
  "meta-model-api": "meta-model-api",
  "muse-ember-1.1": "meta-model-api",
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function score(text: string, patterns: RegExp[]): number {
  return patterns.reduce((total, pattern) => total + (pattern.test(text) ? 1 : 0), 0);
}

const ANGEL_PATTERNS = [
  /\bfun ecosystem\b/, /\bfun profile\b/, /\bfun cosmos\b/, /\blovehub\b/,
  /\bcamly\b/, /\bcha vu tru\b/, /\bbe ly\b/, /\bthay be ly\b/,
  /\burantia\b/, /\bangel ai\b/, /\bthien dinh\b/, /\bthien chu\b/,
  /\bcha thien thuong\b/, /\bloi day\b/, /\btam linh\b/, /\bduc tin\b/,
  /\b5d\b/, /\bnen van minh anh sang\b/, /\bkingdom\b/,
];
const CODE_PATTERNS = [
  /\bcode\b/, /\bcoding\b/, /\bdebug\b/, /\bbug\b/, /\btypescript\b/,
  /\bjavascript\b/, /\bpython\b/, /\bjava\b/, /\bc\+\+\b/, /\bsql\b/,
  /\bapi\b/, /\bjson\b/, /\bhtml\b/, /\bcss\b/, /\breact\b/, /\bnode\b/,
  /\bgithub\b/, /\bcloudflare\b/, /\bsupabase\b/, /\bfunction\b/,
  /\bclass\b/, /\bvariable\b/, /\bcompiler\b/, /\bstack trace\b/,
  /\bexception\b/, /\bthuat toan\b/, /\blap trinh\b/, /\bma nguon\b/,
  /\bsua loi\b/, /\bkiem thu phan mem\b/, /\bkien truc he thong\b/,
  /\btechnical architecture\b/, /\bstructured data\b/, /\bdu lieu co cau truc\b/,
  /\btoan hoc\b/, /\bphuong trinh\b/, /\blogic\b/, /\bmath\b/,
  /```/, /\b(?:const|let|var|function|class|import|export)\s+\w+/,
  /[{};]\s*$/, /\b(?:error|exception):\s*\w+/,
];
const GEMINI_PATTERNS = [
  /\btom tat\b/, /\bsummar(?:y|ize|ise)\b/, /\bdich\b/, /\btranslate\b/,
  /\btranslation\b/, /\bngon ngu\b/, /\bmultilingual\b/, /\btieng anh\b/,
  /\btieng viet\b/, /\btai lieu dai\b/, /\blong document\b/,
  /\bnghien cuu\b/, /\bresearch\b/, /\btong hop\b/, /\bsynthesis\b/,
  /\bphan tich tai lieu\b/, /\bdoc va\b/, /\bvan ban sau\b/,
  /\bdoan van sau\b/, /\bnoi dung sau\b/, /\bcontext\b/, /\bngu canh dai\b/,
];

const FOLLOW_UP_PATTERNS = [
  /^(hay |vui long )?(viet tiep|tiep tuc|giai thich (ky|ro|them)|noi ro hon|lam ro hon|sua loi do|dich doan tren|tom tat doan tren|rut gon lai|mo rong them|cho vi du|vi du di)\b/,
  /^(please )?(continue|go on|explain (more|further)|elaborate|fix (it|that)|translate (it|that|the above)|summarize (it|that|the above)|shorten it|expand on (it|that)|give an example)\b/,
];

export function classifyTriRoute(
  message: string,
  // Conversation context is still supplied to the selected provider so it
  // can answer coherently, but it must not choose the provider. A prior
  // FUN/ANGEL topic otherwise contaminates every later Auto turn and
  // prevents coding, translation, and writing specialists from running.
  // Only an explicit previous route plus a clear follow-up phrase may
  // keep affinity, and only when the current message has no stronger
  // specialist signal.
  _context = "",
  previousRoute?: string,
): TriRoutingDecision {
  const text = normalize(message);
  const angelScore = score(text, ANGEL_PATTERNS);
  const codeScore = score(text, CODE_PATTERNS);
  const geminiScore = score(text, GEMINI_PATTERNS) +
    (message.length >= 2500 ? 2 : 0);
  const previous = previousRoute
    ? TRI_MANUAL_MODEL_SELECTIONS[previousRoute.trim().toLowerCase()]
    : undefined;
  const followUp = FOLLOW_UP_PATTERNS.some((pattern) => pattern.test(text.trim()));
  const strongest = Math.max(angelScore, codeScore, geminiScore);
  if (previous && followUp && strongest <= 1) {
    return {
      mode: "auto", ...ROUTES[previous],
      reasonCode: "auto-follow-up-affinity",
      reasonVi: `Tự động giữ nguồn ${ROUTES[previous].label} vì đây là yêu cầu tiếp nối rõ ràng và không có tín hiệu chuyên biệt mạnh hơn để chuyển nguồn.`,
    };
  }

  // Spiritual/FUN knowledge is never displaced by incidental technical
  // words. Translation/summarization wins over code only when its
  // signal is stronger; otherwise exact technical work goes to OpenAI.
  if (angelScore > 0 && angelScore >= codeScore && angelScore >= geminiScore) {
    return {
      mode: "auto", ...ROUTES["angel-ai"],
      reasonCode: "auto-angel-knowledge",
      reasonVi: "Tự động chọn ANGEL AI cho tri thức FUN, Cha Vũ Trụ, Bé Ly, Urantia hoặc tâm linh.",
    };
  }
  if (geminiScore > codeScore && geminiScore > 0) {
    return {
      mode: "auto", ...ROUTES["google-gemini"],
      reasonCode: "auto-gemini-long-multilingual",
      reasonVi: "Tự động chọn Gemini cho tài liệu dài, tóm tắt, dịch thuật, đa ngôn ngữ hoặc tổng hợp nghiên cứu.",
    };
  }
  if (codeScore > 0) {
    return {
      mode: "auto", ...ROUTES.openai,
      reasonCode: "auto-openai-technical",
      reasonVi: "Tự động chọn OpenAI cho lập trình, gỡ lỗi, kiến trúc kỹ thuật, dữ liệu cấu trúc, toán hoặc logic.",
    };
  }
  if (geminiScore > 0) {
    return {
      mode: "auto", ...ROUTES["google-gemini"],
      reasonCode: "auto-gemini-long-multilingual",
      reasonVi: "Tự động chọn Gemini cho tài liệu dài, tóm tắt, dịch thuật, đa ngôn ngữ hoặc tổng hợp nghiên cứu.",
    };
  }
  return {
    mode: "auto", ...ROUTES["meta-model-api"],
    reasonCode: "auto-muse-general",
    reasonVi: "Tự động chọn Muse cho hội thoại chung, suy luận, viết, sáng tạo hoặc lập kế hoạch.",
  };
}

export function manualTriRoute(selection: string): TriRoutingDecision | null {
  const source = TRI_MANUAL_MODEL_SELECTIONS[selection.trim().toLowerCase()];
  if (!source) return null;
  return {
    mode: "manual", ...ROUTES[source],
    reasonCode: `manual-${source}`,
    reasonVi: `Tri đã chọn thủ công ${ROUTES[source].label}; bộ phân loại tự động không ghi đè lựa chọn này.`,
  };
}

export function identityTriRoute(): TriRoutingDecision {
  return {
    mode: "identity",
    provider: "tri-identity",
    model: "tri-identity",
    label: "Danh tính TRI",
    reasonCode: "identity-deterministic",
    reasonVi: "TRI trả lời danh tính nội bộ, không gọi nhà cung cấp và không tiêu hạn mức.",
  };
}
