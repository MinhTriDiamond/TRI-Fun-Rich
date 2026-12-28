import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const index = read("public/index.html");
const chat = read("public/assets/tri-chat.js");
const css = read("public/assets/tri-ui-final.css");
const provider = read("src/brain/provider.ts");
const plan = read("docs/tri-chat-uiux-plan-2026-12-28.md");

// Conversation shell and bottom composer.
assert.ok(index.includes('id="triChatThread"'));
assert.ok(index.includes('role="log"'));
assert.ok(index.includes('<textarea id="triChatInput"'));
assert.ok(index.includes('id="triChatNew"'));
assert.ok(index.includes('id="triChatDelete"'));
assert.ok(index.includes('id="triChatScrollBottom"'));
assert.ok(index.includes("Lịch sử chỉ lưu trên trình duyệt này"));
assert.ok(css.includes(".tri-chat-thread{position:relative;flex:1"));
assert.ok(css.includes("overflow-y:auto"));
assert.ok(css.includes(".tri-chat-main .tri-chat-box{flex:none;position:sticky;bottom:0"));
assert.ok(css.includes("env(safe-area-inset-bottom)"));
assert.ok(css.includes("@media(max-width:820px)"));
assert.ok(css.includes("prefers-reduced-motion"));

// Composer, streaming, stop and scroll behavior.
assert.ok(chat.includes('event.key === "Enter" && !event.shiftKey'));
assert.ok(chat.includes("input.scrollHeight"));
assert.ok(chat.includes("send.disabled = loading || !input.value.trim()"));
assert.ok(chat.includes("controller.abort()"));
assert.ok(chat.includes("nearBottom()"));
assert.ok(chat.includes("scrollButton.hidden = nearBottom()"));
assert.ok(chat.includes('eventName === "delta"'));
assert.ok(chat.includes("tri-typing"));

// Edit/resend, regenerate, retry, copy, new/delete and persistence.
assert.ok(chat.includes('actionButton("Sửa", "edit"'));
assert.ok(chat.includes('actionButton("Lưu và gửi lại", "save-edit"'));
assert.ok(chat.includes('actionButton("Hủy sửa", "cancel-edit"'));
assert.ok(chat.includes("messages = messages.slice(0, index + 1)"));
assert.ok(chat.includes('actionButton("Tạo lại", "regenerate"'));
assert.ok(chat.includes('actionButton("Thử lại", "retry"'));
assert.ok(chat.includes('actionButton("Sao chép", "copy"'));
assert.ok(chat.includes("localStorage.setItem(STORAGE_KEY"));
assert.ok(chat.includes("localStorage.removeItem(STORAGE_KEY"));
assert.ok(chat.includes("loadMessages()"));

// Bounded context through the existing server contract.
assert.ok(chat.includes("MAX_CONTEXT_CHARS = 3500"));
assert.ok(chat.includes("MAX_CONTEXT_MESSAGES = 12"));
assert.ok(chat.includes("body: JSON.stringify({ message: user.text, context: context })"));

// Safe rendering: DOM text nodes, no raw model HTML except fixed typing dots.
assert.ok(chat.includes("document.createTextNode"));
assert.ok(chat.includes("renderMarkdown"));
assert.ok(!chat.includes("bubble.innerHTML = message.text"));
assert.ok(chat.includes('link.rel = "noopener noreferrer"'));

// TRI identity enforcement while ANGEL AI remains a knowledge source.
assert.ok(provider.includes("Bạn là TRI - Triumph"));
assert.ok(provider.includes("Không tự giới thiệu là Angel AI"));
assert.ok(provider.includes("Tôi là TRI - Triumph"));
assert.ok(provider.includes("body: JSON.stringify({ messages })"));
assert.ok(provider.includes("https://zghvgxwdpsapvuvvdgjl.supabase.co/functions/v1/angel-chat"));
assert.ok(!provider.includes("ssjoetiitctqzapymtzl"));

// Plan and production gate.
assert.ok(plan.includes("Cổng production"));
assert.ok(plan.includes("TRI - Triumph Production"));
assert.ok(plan.includes("Angel GPT kiểm toán"));

console.log("tri-chat-uiux: ok");
