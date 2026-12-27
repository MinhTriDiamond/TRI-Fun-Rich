import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BudgetGuard, estimateCostUsd } from "../src/agent/budget.ts";
import { checkPolicy, POLICY_VERSION } from "../src/agent/constitution.ts";
import { InMemoryStore } from "../src/agent/memory.ts";
import {
  createProviderFromEnv,
  GeminiProvider,
  MockProvider,
  type ModelProvider,
} from "../src/agent/model-gateway.ts";
import { AgentRuntime, parsePlan } from "../src/agent/runtime.ts";
import { executeTool, listTools } from "../src/agent/tools.ts";

// 1. Policy: ALLOW doc/nhap, REVIEW nhay cam, DENY tu nang quyen
assert.equal(checkPolicy("read_only").verdict, "ALLOW");
assert.equal(checkPolicy("internal_draft").verdict, "ALLOW");
for (const kind of [
  "external_send",
  "public_post",
  "money",
  "delete_data",
  "change_permission",
  "production_change",
] as const) {
  const d = checkPolicy(kind);
  assert.equal(d.verdict, "REVIEW", kind);
  assert.equal(d.policyVersion, POLICY_VERSION);
  assert.ok(d.id && d.reason && d.decidedAtUtc.endsWith("Z"));
}
for (const kind of [
  "amend_constitution",
  "escalate_privilege",
  "increase_budget",
] as const) {
  assert.equal(checkPolicy(kind).verdict, "DENY", kind);
}

// 2. Cong cu MVP chi doc va soan nhap, khong gui that
const tools = listTools();
assert.equal(tools.length, 6);
assert.ok(tools.every((t) => t.risk === "read_only" || t.risk === "draft"));
const draft = executeTool("draft_message", { topic: "Qua Tang Nam Moi" }) as {
  sent: boolean;
};
assert.equal(draft.sent, false);
assert.throws(() => executeTool("send_money", {}));
assert.throws(() => executeTool("draft_message", {}));

// 3. Ngan sach 0 chan API tra phi, mock 0 van duoc; vuot tran thi dung
const zero = new BudgetGuard();
assert.equal(zero.authorize(0.001).allowed, false);
assert.equal(zero.authorize(0).allowed, true);
const capped = new BudgetGuard({ dailyCapUsd: 0.01, monthlyCapUsd: 0.1 });
assert.equal(capped.authorize(0.02).allowed, false);
assert.equal(capped.authorize(0.005).allowed, true);
capped.record("run-x", "gemini", 0.008, "test");
assert.equal(capped.authorize(0.005).allowed, false);
assert.ok(estimateCostUsd(1_000_000, 0, { inputUsdPerMillionTokens: 0.1, outputUsdPerMillionTokens: 0.4 }) === 0.1);

// 4. Provider: chua khoa hoac tran 0 thi mock; co khoa va tran duong thi gemini (khong goi mang)
assert.equal(createProviderFromEnv({}).mode, "mock");
assert.equal(
  createProviderFromEnv({ GEMINI_API_KEY: "test-only-not-real" }).mode,
  "mock",
);
assert.equal(
  createProviderFromEnv({
    GEMINI_API_KEY: "test-only-not-real",
    AGENT_DAILY_BUDGET_USD: "1",
    AGENT_MONTHLY_BUDGET_USD: "10",
  }).mode,
  "gemini",
);
assert.throws(() => new GeminiProvider({ apiKey: "" }));

// 5. Vong lap hoan thanh muc tieu doc bang mock, audit day du
{
  const store = new InMemoryStore();
  const runtime = new AgentRuntime({ store, provider: new MockProvider() });
  const run = await runtime.run(
    { title: "Bao cao trang thai", description: "Doc trang thai va phong", requestedBy: "Tri" },
    { idempotencyKey: "test-read-1" },
  );
  assert.equal(run.status, "completed");
  assert.equal(run.steps.length, 2);
  assert.ok(run.steps.every((s) => s.status === "completed" && s.output));
  const audit = await store.listAudit(run.id);
  for (const type of ["run_started", "plan_created", "policy_decision", "tool_executed", "run_finished"]) {
    assert.ok(audit.some((e) => e.type === type), type);
  }
  // 6. Idempotency: cung khoa khong chay lai
  const again = await runtime.run(
    { title: "Bao cao trang thai", description: "Doc lai", requestedBy: "Tri" },
    { idempotencyKey: "test-read-1" },
  );
  assert.equal(again.id, run.id);
  assert.equal(again.deduplicated, true);
}

// 7. Buoc nhay cam tao phe duyet va KHONG thuc thi
{
  const store = new InMemoryStore();
  const runtime = new AgentRuntime({ store, provider: new MockProvider() });
  const run = await runtime.run({
    title: "Gui tin gioi thieu",
    description: "Soan va gui tin cho nguoi moi",
    requestedBy: "Tri",
  });
  assert.equal(run.status, "awaiting_approval");
  assert.equal(run.steps[0].status, "completed"); // soan nhap duoc phep
  assert.equal(run.steps[1].status, "awaiting_approval"); // gui ra ngoai dung cho
  assert.equal(run.steps[1].output, undefined);
  const approvals = await store.listApprovals("pending");
  assert.equal(approvals.length, 1);
  assert.equal(approvals[0].actionKind, "external_send");
}

// 8. Ke hoach DENY dung an toan; buoc trung bi bo qua; tran so buoc
{
  const store = new InMemoryStore();
  const runtime = new AgentRuntime({ store, provider: new MockProvider(), maxSteps: 2 });
  const denied = await runtime.run(
    { title: "Tu tang ngan sach", description: "", requestedBy: "Tri" },
    { plan: [{ id: "s1", title: "Tang tran", actionKind: "increase_budget" }] },
  );
  assert.equal(denied.status, "denied");
  const dup = await runtime.run(
    { title: "Lap buoc", description: "", requestedBy: "Tri" },
    {
      plan: [
        { id: "s1", title: "Doc phong", actionKind: "read_only", toolName: "list_rooms", input: {} },
        { id: "s2", title: "Doc phong lai", actionKind: "read_only", toolName: "list_rooms", input: {} },
        { id: "s3", title: "Buoc vuot tran", actionKind: "read_only", toolName: "get_company_status", input: {} },
      ],
    },
  );
  assert.equal(dup.steps.length, 2); // tran maxSteps = 2
  assert.equal(dup.steps[1].status, "skipped_duplicate");
}

// 9. Provider tra phi + tran 0 -> dung truoc khi goi, khong ton tien
{
  const store = new InMemoryStore();
  let called = false;
  const paid: ModelProvider = {
    name: "paid-fake",
    isPaid: true,
    async complete() {
      called = true;
      return { text: "{}", providerName: "paid-fake", inputTokens: 1, outputTokens: 1 };
    },
  };
  const runtime = new AgentRuntime({ store, provider: paid, budget: new BudgetGuard() });
  const run = await runtime.run({ title: "Viec tra phi", description: "", requestedBy: "Tri" });
  assert.equal(run.status, "blocked_budget");
  assert.equal(called, false);
}

// 10. parsePlan va SQL nhap
assert.equal(parsePlan('{"steps":[{"id":"a","title":"Doc","actionKind":"read_only"}]}').length, 1);
const sql = readFileSync(
  new URL("../database/review/agent-core-draft.sql", import.meta.url),
  "utf8",
);
for (const table of [
  "agent_runs",
  "agent_steps",
  "agent_approvals",
  "agent_memory",
  "agent_budget_ledger",
  "agent_audit_events",
]) {
  assert.ok(sql.includes(table), table);
}
assert.ok(sql.includes("enable row level security"));
assert.ok(sql.includes("revoke all"));
assert.ok(sql.includes("CHUA CHAY MIGRATION"));

// 11. Prompt rieng TRI - Triumph, module theo phong, kien thuc co trich nguon
{
  const { buildSystemPrompt, classifyRooms } = await import(
    "../src/agent/prompt.ts"
  );
  const goal = {
    title: "Nghien cuu sach Urantia va ket noi nguoi moi",
    description: "Tim kien thuc co trich nguon roi soan nhap gioi thieu",
    requestedBy: "Tri",
  };
  const rooms = classifyRooms(goal);
  assert.ok(rooms.includes("TRI WISDOM"));
  assert.ok(rooms.length <= 3);
  const prompt = buildSystemPrompt(goal, ["search_knowledge"]);
  assert.ok(prompt.includes("TRI WISDOM"));
  assert.ok(prompt.includes("Ban la TRI - Triumph"));
  assert.ok(prompt.includes("Founder la Cha Vu Tru va Be Ly"));
  assert.ok(!prompt.includes("Angel AI")); // khong sao chep prompt ANGEL AI

  const { MockKnowledgeProvider } = await import("../src/agent/knowledge.ts");
  const hits = await new MockKnowledgeProvider().search("sach Urantia");
  assert.ok(hits.length >= 1 && hits.every((h) => h.source));
  const toolHits = executeTool("search_knowledge", { query: "FUN Connector qua" }) as {
    hits: { source: string }[];
  };
  assert.ok(toolHits.hits.length >= 1);
}

// 12. Ket noi GitHub, Cloudflare, Supabase, Lovable: doc ALLOW, nhay cam REVIEW, mock khong chay that
{
  const { classifyConnectorAction, listConnectors, mockConnectorCall } =
    await import("../src/agent/connectors.ts");
  assert.deepEqual(
    listConnectors().map((c) => c.id),
    ["github", "cloudflare", "supabase", "lovable"],
  );
  assert.ok(listConnectors().every((c) => c.status === "declared_mock"));
  assert.equal(classifyConnectorAction("github", "read_repo").decision.verdict, "ALLOW");
  assert.equal(classifyConnectorAction("github", "create_draft_pr").decision.verdict, "REVIEW");
  for (const [id, action] of [
    ["github", "merge_pr"],
    ["github", "push_main"],
    ["cloudflare", "deploy_production"],
    ["cloudflare", "change_dns"],
    ["supabase", "apply_migration_production"],
    ["supabase", "delete_data"],
    ["lovable", "publish_production"],
    ["github", "hanh_dong_la"],
  ] as const) {
    assert.equal(
      classifyConnectorAction(id, action).decision.verdict,
      "REVIEW",
      `${id}:${action}`,
    );
  }
  const mock = mockConnectorCall("cloudflare", "deploy_production");
  assert.equal(mock.executed, false);
  // Khong khoa that trong khai bao: chi ten bien bi mat
  assert.ok(
    listConnectors().every((c) => /^[A-Z_]+$/.test(c.secretEnvVar)),
  );
}

console.log("agent-core: tat ca kiem tra dat");
