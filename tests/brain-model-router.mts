import assert from "node:assert";
import { readFileSync } from "node:fs";
import {
  classifyTriRoute,
  identityTriRoute,
  manualTriRoute,
} from "../src/brain/model-router.ts";

assert.equal(classifyTriRoute("FUN Ecosystem là gì?").provider, "angel-ai");
assert.equal(classifyTriRoute("Cha Vũ Trụ và Bé Ly dạy gì về thiền định?").provider, "angel-ai");
assert.equal(classifyTriRoute("Explain this Urantia teaching").provider, "angel-ai");
assert.equal(classifyTriRoute("Sửa lỗi TypeScript và debug API JSON này").provider, "openai");
assert.equal(classifyTriRoute("Write Python code and explain the algorithm").provider, "openai");
assert.equal(classifyTriRoute("Giải phương trình toán học này bằng logic").provider, "openai");
assert.equal(classifyTriRoute("Tóm tắt và dịch tài liệu dài này sang tiếng Anh").provider, "google-gemini");
assert.equal(classifyTriRoute("Summarize this long document and translate it").provider, "google-gemini");
assert.equal(classifyTriRoute("Nghiên cứu và tổng hợp các nguồn về chủ đề này").provider, "google-gemini");
assert.equal(classifyTriRoute("Hãy viết một kế hoạch sáng tạo cho tuần này").provider, "meta-model-api");
assert.equal(classifyTriRoute("Hello, how are you today?").provider, "meta-model-api");
assert.equal(classifyTriRoute("Nội dung chung " + "x".repeat(2600)).provider, "google-gemini");
// Regression for the live Auto sequence: stale FUN/ANGEL conversation
// context must not override the current coding, translation, or writing
// request. Context remains available to the selected provider for the
// answer, but only the current prompt participates in classification.
const staleFunContext = [
  "Tri: FUN Ecosystem là gì?",
  "TRI: FUN Ecosystem, FUN Profile, LoveHUB, CAMLY, Cha Vũ Trụ, Bé Ly và Urantia.",
].join("\n\n");
assert.equal(classifyTriRoute("FUN Ecosystem là gì?", "").provider, "angel-ai");
assert.equal(
  classifyTriRoute("Viết hàm TypeScript kiểm tra số nguyên tố và debug API JSON", staleFunContext).provider,
  "openai",
);
assert.equal(
  classifyTriRoute("Dịch đoạn văn sau sang tiếng Anh", staleFunContext).provider,
  "google-gemini",
);
assert.equal(
  classifyTriRoute("Hãy viết một đoạn văn sáng tạo về lòng biết ơn", staleFunContext).provider,
  "meta-model-api",
);
assert.equal(classifyTriRoute("Nội dung chung", "x".repeat(2600)).provider, "meta-model-api");
assert.equal(manualTriRoute("gemini")?.model, "gemini-3.5-flash-lite");
assert.equal(manualTriRoute("gpt-6-luna")?.provider, "openai");
assert.equal(manualTriRoute("muse")?.provider, "meta-model-api");
assert.equal(manualTriRoute("angel-ai")?.provider, "angel-ai");
assert.equal(manualTriRoute("unknown"), null);
assert.equal(identityTriRoute().provider, "tri-identity");

const index = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
for (const label of ["Tự động - Auto", "ANGEL AI", "Gemini", "OpenAI", "Muse"]) {
  assert.ok(index.includes(label), label);
}
const chat = readFileSync(new URL("../public/assets/tri-chat.js", import.meta.url), "utf8");
assert.ok(chat.includes("model: modelOverride || selectedModel"));
assert.ok(chat.includes("Lý do chọn nguồn"));
assert.ok(chat.includes("TRI không tự chuyển sang nguồn khác"));
console.log("brain-model-router: Vietnamese/English classifier, manual override mapping, identity and selector UI tests passed");
