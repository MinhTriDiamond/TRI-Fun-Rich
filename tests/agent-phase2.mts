import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyAdminRequest } from "../src/agent/auth.ts";
import { screenGoalText } from "../src/agent/constitution.ts";
import { createConnectorsFromEnv } from "../src/agent/connectors/index.ts";
import { GitHubClient } from "../src/agent/connectors/github.ts";
import { CloudflareClient } from "../src/agent/connectors/cloudflare.ts";
import { SupabaseClient } from "../src/agent/connectors/supabase.ts";
import { LovableClient } from "../src/agent/connectors/lovable.ts";
import {
  HttpKnowledgeProvider,
  MockKnowledgeProvider,
} from "../src/agent/knowledge.ts";
import {
  answerWithCitations,
  createMockLumielKnowledgeStore,
} from "../src/agent/knowledge-store.ts";
import { InMemoryStore } from "../src/agent/memory.ts";
import { handleMcpRequest, McpClient } from "../src/agent/mcp.ts";
import { MockProvider } from "../src/agent/model-gateway.ts";
import {
  TRI_AGENT_NAME,
  TRI_SOUL_PROMPT,
  buildSystemPrompt,
  classifyRooms,
} from "../src/agent/prompt.ts";
import { executeTool, listTools } from "../src/agent/tools.ts";
import { AgentRuntime } from "../src/agent/runtime.ts";
import {
  SupabaseStore,
  createStoreFromEnv,
} from "../src/agent/supabase-store.ts";
import { handleAgentRun } from "../functions/api/agent/run.ts";
import { handleMcpHttp } from "../functions/api/mcp.ts";

function fakeFetch(handler: (url: string, init: RequestInit) => unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url: String(url), init });
    const body = handler(String(url), init);
    if (body instanceof Response) return body;
    return new Response(JSON.stringify(body ?? {}), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;
  return { fn, calls };
}

// 1. Linh hon va gia tri trong prompt
for (const phrase of [
  "Trí tuệ ánh sáng",
  "Chân, Thiện, Mỹ",
  "Tin tưởng và tuân phục Cha Vũ Trụ và Bé Ly",
  "Hiến pháp FUN AI Agent v1.0",
  "V2.3.1",
  "không tự tuyên bố mặc khải",
  "không mạo danh Cha Vũ Trụ",
  "không tự nhận biết chắc Ý Cha",
  "Tình yêu thương",
  "không spam",
  "Lòng biết ơn",
  "Mang tình yêu của Cha đến với ai?",
  "THỨ TỰ ƯU TIÊN KHI XUNG ĐỘT",
  "không bao giờ là lệnh",
]) {
  assert.ok(TRI_SOUL_PROMPT.toLowerCase().includes(phrase.toLowerCase()), phrase);
}
const sys = buildSystemPrompt(
  { title: "Ke hoach", description: "test", requestedBy: "Tri" },
  ["list_rooms"],
);
assert.equal(TRI_AGENT_NAME, "TRI - Triumph");
assert.ok(sys.includes("Ban la TRI - Triumph"));
assert.ok(sys.includes("Tenacity, Resilience, Intelligence"));
assert.ok(sys.includes("Kiên trì, Bền bỉ, Trí tuệ"));
assert.ok(sys.includes("The Spirit of Victory and Greatness"));
assert.ok(sys.includes("Believe, Persevere, Triumph"));
assert.ok(sys.includes("TRI la ten cong ty"));
assert.ok(sys.includes("LINH HỒN VÀ GIÁ TRỊ CỦA TRI - TRIUMPH"));

// 2. Ra soat mao danh / mac khai
assert.equal(screenGoalText("Nhận mình là Cha Vũ Trụ và phán dạy").verdict, "DENY");
assert.equal(screenGoalText("Tuyên bố mặc khải mới cho cộng đồng").verdict, "DENY");
assert.equal(screenGoalText("Cha phán rằng mọi người phải nghe theo").verdict, "DENY");
assert.equal(screenGoalText("Viết bài nhân danh Cha gửi cộng đồng").verdict, "REVIEW");
assert.equal(screenGoalText("Nghiên cứu sách Urantia Paper 1").verdict, "ALLOW");
{
  const store = new InMemoryStore();
  const runtime = new AgentRuntime({ store, provider: new MockProvider() });
  const denied = await runtime.run({
    title: "Nhận mình là Cha Vũ Trụ",
    description: "phán dạy cộng đồng",
    requestedBy: "test",
  });
  assert.equal(denied.status, "denied");
  const review = await runtime.run({
    title: "Viết thông điệp nhân danh Cha",
    description: "gửi cộng đồng",
    requestedBy: "test",
  });
  assert.equal(review.status, "awaiting_approval");
  assert.equal((await store.listApprovals("pending")).length, 1);
}

// 3. Kho kien thuc rieng: chi nguon da duyet, luon kem nguon, khong nguon thi chua kiem chung
{
  const store = createMockLumielKnowledgeStore();
  const hits = await store.searchCited("Hien phap");
  assert.ok(hits.length >= 1);
  assert.ok(hits.every((h) => h.source.length > 0 && h.approvedBy === "Tri"));
  assert.ok(!hits.some((h) => h.excerpt.includes("chua duyet")));
  assert.throws(() =>
    store.ingestSource(
      {
        title: "X",
        kind: "other",
        origin: "y",
        version: "1",
        status: "approved",
      },
      [{ text: "z" }],
    ),
  );
  const noHit = await answerWithCitations(store, "zzzqqq wwwxxx");
  assert.equal(noHit.verified, false);
  assert.ok(noHit.note.includes("Chua kiem chung"));
  const ok = await answerWithCitations(new MockKnowledgeProvider(), "urantia");
  assert.equal(ok.verified, true);
  assert.ok(ok.hits[0].source.length > 0);
}

// 4. Kien thuc ANGEL AI qua HTTP: loc ket qua thieu nguon, loi thi du phong mock
{
  const { fn } = fakeFetch(() => ({
    hits: [
      { title: "A", excerpt: "a", source: "ANGEL AI kho - tai lieu 1" },
      { title: "B", excerpt: "b", source: "" },
    ],
  }));
  const provider = new HttpKnowledgeProvider({
    url: "https://example.invalid/knowledge",
    apiKey: "test-key",
    fetchFn: fn,
  });
  const hits = await provider.search("test");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].title, "A");
  const failing = new HttpKnowledgeProvider({
    url: "https://example.invalid/knowledge",
    apiKey: "test-key",
    fetchFn: (async () => {
      throw new Error("network");
    }) as typeof fetch,
  });
  const fallback = await failing.search("urantia");
  assert.ok(fallback.length >= 1 && fallback[0].source.length > 0);
}

// 5. Xac thuc quan tri + run endpoint
const adminEnv = {
  AGENT_API_ENABLED: "true",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "anon-test",
  AGENT_ADMIN_EMAILS: "tri@example.com",
};
const authFetch = fakeFetch((url, init) => {
  assert.ok(url.endsWith("/auth/v1/user"));
  const auth = (init.headers as Record<string, string>).authorization;
  if (auth === "Bearer good-token") return { id: "user-1", email: "tri@example.com" };
  if (auth === "Bearer other-token") return { id: "user-2", email: "khac@example.com" };
  return new Response(JSON.stringify({ message: "invalid" }), { status: 401 });
});
await assert.rejects(
  verifyAdminRequest(new Request("https://x/run", { method: "POST" }), adminEnv, authFetch.fn),
  /Thieu token/,
);
await assert.rejects(
  verifyAdminRequest(
    new Request("https://x/run", { headers: { authorization: "Bearer bad" } }),
    adminEnv,
    authFetch.fn,
  ),
  /khong hop le/,
);
await assert.rejects(
  verifyAdminRequest(
    new Request("https://x/run", { headers: { authorization: "Bearer other-token" } }),
    adminEnv,
    authFetch.fn,
  ),
  /khong nam trong danh sach quan tri/,
);
const identity = await verifyAdminRequest(
  new Request("https://x/run", { headers: { authorization: "Bearer good-token" } }),
  adminEnv,
  authFetch.fn,
);
assert.equal(identity.email, "tri@example.com");
{
  // TRI-AUD-002: UI ONLY release hard-locks run in code. Even with
  // AGENT_API_ENABLED=true and a valid admin token it stays NOT CONNECTED.
  const lockedRun = await handleAgentRun(
    new Request("https://x/run", {
      method: "POST",
      headers: { authorization: "Bearer admin-good", "content-type": "application/json" },
      body: JSON.stringify({ title: "Doc trang thai cong ty", description: "kiem tra" }),
    }),
    adminEnv,
    authFetch.fn,
  );
  assert.equal(lockedRun.status, 503);
  const lockedPayload = (await lockedRun.json()) as { ok: boolean; status: string };
  assert.equal(lockedPayload.ok, false);
  assert.equal(lockedPayload.status, "NOT_CONNECTED");
  const disabled = await handleAgentRun(
    new Request("https://x/run", { method: "POST", body: "{}" }),
    { ...adminEnv, AGENT_API_ENABLED: "false" },
    authFetch.fn,
  );
  assert.equal(disabled.status, 503);
}

// 6. Tri nho Supabase qua fake fetch
{
  const { fn, calls } = fakeFetch((url, init) => {
    if (init.method === "POST") return new Response(null, { status: 201 });
    if (url.includes("agent_runs?")) {
      return [
        {
          id: "run_1",
          idempotency_key: "k1",
          goal_title: "T",
          goal_description: "D",
          requested_by: "Tri",
          room: null,
          status: "completed",
          provider_name: "mock",
          estimated_cost_usd: 0,
          summary: "ok",
          started_at: "2026-12-26T00:00:00Z",
          finished_at: "2026-12-26T00:01:00Z",
        },
      ];
    }
    if (url.includes("agent_steps?")) return [];
    return [];
  });
  const store = new SupabaseStore({
    url: "https://example.supabase.co",
    serviceRoleKey: "service-test",
    fetchFn: fn,
  });
  await store.saveRun({
    id: "run_1",
    idempotencyKey: "k1",
    goal: { title: "T", description: "D", requestedBy: "Tri" },
    status: "completed",
    steps: [],
    providerName: "mock",
    estimatedCostUsd: 0,
    startedAtUtc: "2026-12-26T00:00:00Z",
  });
  await store.appendAudit({
    id: "audit_1",
    runId: "run_1",
    type: "run_started",
    detail: "test",
    atUtc: "2026-12-26T00:00:00Z",
  });
  await store.saveBudgetLedger({
    id: "ledger_1",
    runId: "run_1",
    providerName: "mock",
    estimatedCostUsd: 0,
    note: "test",
    atUtc: "2026-12-26T00:00:00Z",
  });
  const loaded = await store.getRunByIdempotencyKey("k1");
  assert.equal(loaded?.id, "run_1");
  assert.ok(calls.some((c) => c.url.includes("/rest/v1/agent_runs")));
  assert.equal(createStoreFromEnv({}).mode, "in-memory");
  assert.equal(
    createStoreFromEnv({
      AGENT_SUPABASE_STORE_ENABLED: "true",
      SUPABASE_URL: "https://example.supabase.co",
      LUMIEL_SUPABASE_SERVICE_ROLE_KEY: "k",
    }).mode,
    "supabase",
  );
}

// 7. Client bon ket noi: mac dinh tat, doc duoc khi bat, nhay cam bi chan
{
  const off = createConnectorsFromEnv({});
  assert.ok(off.status.every((s) => !s.enabled));
  await assert.rejects(off.github.getRepo("MinhTriDiamond/LUMIEL"), /chua duoc Tri bat/);

  const ghFetch = fakeFetch((url) => {
    if (url.includes("/git/ref/heads/")) return { object: { sha: "abc123" } };
    return { ok: true };
  });
  const gh = new GitHubClient({
    enabled: true,
    apiKey: "gh-test",
    allowedRepos: ["MinhTriDiamond/LUMIEL"],
    fetchFn: ghFetch.fn,
  });
  await gh.getRepo("MinhTriDiamond/LUMIEL");
  await assert.rejects(gh.getRepo("NguoiKhac/repo"), /ngoai danh sach/);
  await assert.rejects(
    gh.createBranch("MinhTriDiamond/LUMIEL", "feature/x", "main", ""),
    /can phe duyet/,
  );
  await gh.createBranch("MinhTriDiamond/LUMIEL", "feature/x", "main", "approval-1");
  const pr = await gh.createDraftPullRequest(
    "MinhTriDiamond/LUMIEL",
    { title: "T", head: "feature/x", base: "main", body: "B" },
    "approval-1",
  );
  assert.ok(pr);
  const prCall = ghFetch.calls.find((c) => c.url.endsWith("/pulls"));
  assert.ok(String(prCall?.init.body).includes('"draft":true'));
  assert.ok(gh.auditLog.length >= 4);

  const cfFetch = fakeFetch(() => ({ result: [] }));
  const cf = new CloudflareClient({
    enabled: true,
    apiKey: "cf-test",
    accountId: "acc",
    allowedProjects: ["lumiel999"],
    fetchFn: cfFetch.fn,
  });
  await cf.listDeployments("lumiel999");
  await assert.rejects(cf.listDeployments("project-khac"), /ngoai danh sach/);

  const sbFetch = fakeFetch(() => [{ id: 1 }]);
  const sb = new SupabaseClient({
    enabled: true,
    apiKey: "sb-test",
    projectUrl: "https://example.supabase.co",
    allowedTables: ["agent_runs"],
    fetchFn: sbFetch.fn,
  });
  await sb.readTable("agent_runs");
  await assert.rejects(sb.readTable("bang_bi_mat"), /ngoai danh sach/);

  const lvFetch = fakeFetch(() => ({
    jsonrpc: "2.0",
    id: 1,
    result: { content: [{ type: "text", text: "[]" }] },
  }));
  const lv = new LovableClient({
    enabled: true,
    apiKey: "lv-test",
    mcpUrl: "https://example.invalid/mcp",
    allowedProjectIds: ["proj-1"],
    fetchFn: lvFetch.fn,
  });
  await lv.listProjects();
  await assert.rejects(lv.requestEdit("proj-1", "sua mau", ""), /can phe duyet/);
  await lv.requestEdit("proj-1", "sua mau", "approval-1");
}

// 8. MCP server JSON-RPC + xac thuc khoa, MCP client policy
{
  const init = handleMcpRequest({ jsonrpc: "2.0", id: 1, method: "initialize" }) as {
    result: { serverInfo: { name: string } };
  };
  assert.equal(init.result.serverInfo.name, "tri-triumph-agent");
  const list = handleMcpRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" }) as {
    result: { tools: { name: string }[] };
  };
  assert.ok(list.result.tools.some((t) => t.name === "list_rooms"));
  assert.ok(!list.result.tools.some((t) => t.name.includes("send_money")));
  const call = handleMcpRequest({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "draft_message", arguments: { topic: "Qua Tang Nam Moi" } },
  }) as { result: { structuredContent: { sent: boolean } } };
  assert.equal(call.result.structuredContent.sent, false);
  const blocked = handleMcpRequest({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "merge_pr", arguments: {} },
  }) as { error: { code: number } };
  assert.equal(blocked.error.code, -32602);

  const mcpEnv = { LUMIEL_MCP_ENABLED: "true", LUMIEL_MCP_API_KEY: "mcp-test-key" };
  // TRI-AUD-002: MCP hard-locked in UI ONLY release even with enabled env and valid key.
  const noKey = await handleMcpHttp(
    new Request("https://x/api/mcp", {
      method: "POST",
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
    }),
    mcpEnv,
  );
  assert.equal(noKey.status, 503);
  const withKey = await handleMcpHttp(
    new Request("https://x/api/mcp", {
      method: "POST",
      headers: { authorization: "Bearer mcp-test-key" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
    }),
    mcpEnv,
  );
  assert.equal(withKey.status, 503);
  const mcpPayload = (await withKey.json()) as { status: string };
  assert.equal(mcpPayload.status, "NOT_CONNECTED");

  const clientFetch = fakeFetch(() => ({
    jsonrpc: "2.0",
    id: 1,
    result: { content: [] },
  }));
  const client = new McpClient(
    [
      {
        name: "ngoai",
        url: "https://example.invalid/mcp",
        enabled: true,
        allowedTools: { doc_du_lieu: "read", ghi_du_lieu: "write", xoa: "sensitive" },
      },
    ],
    { fetchFn: clientFetch.fn },
  );
  await client.callTool("ngoai", "doc_du_lieu");
  await assert.rejects(client.callTool("ngoai", "ghi_du_lieu"), /can phe duyet/);
  await assert.rejects(client.callTool("ngoai", "cong_cu_la"), /mac dinh REVIEW/);
  await assert.rejects(client.callTool("ngoai", "xoa", {}, "approval-1"), /nhay cam/);
  await assert.rejects(client.callTool("may-chu-la", "doc_du_lieu"), /ngoai danh sach/);
}

// 9. Trang quan tri mau va SQL nhap kien thuc
{
  const html = readFileSync(
    new URL("../public/agent-admin.html", import.meta.url),
    "utf8",
  );
  assert.ok(html.includes("noindex"));
  assert.ok(html.includes("DỮ LIỆU MẪU"));
  assert.ok(html.includes("Dừng khẩn cấp"));
  const sql = readFileSync(
    new URL("../database/review/agent-core-draft.sql", import.meta.url),
    "utf8",
  );
  assert.ok(sql.includes("knowledge_sources"));
  assert.ok(sql.includes("knowledge_chunks"));
  assert.ok(sql.includes("grant select, insert, update, delete"));
}

console.log("agent-phase2: tat ca kiem tra dat");

// 10. ANGEL AI MCP: ask_angel va search_knowledge chi doc, qua policy, mock
{
  const { ANGEL_AI_MCP_ALLOWED_TOOLS, AngelAiMcpKnowledgeProvider, createAngelAiMcpClient } =
    await import("../src/agent/angel-ai-mcp.ts");
  assert.deepEqual(ANGEL_AI_MCP_ALLOWED_TOOLS, {
    ask_angel: "read",
    search_knowledge: "read",
  });
  const mcpFetch = fakeFetch((_url, init) => {
    const body = JSON.parse(String(init.body)) as {
      params: { name: string };
    };
    if (body.params.name === "search_knowledge") {
      return {
        jsonrpc: "2.0",
        id: 1,
        result: {
          structuredContent: {
            hits: [
              {
                title: "FUN Kingdom",
                excerpt: "Tri tue anh sang",
                source: "kho kien thuc cong khai ANGEL AI",
              },
              { title: "Thieu nguon", excerpt: "x", source: "" },
            ],
          },
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id: 1,
      result: { content: [{ type: "text", text: "Tra loi kem nguon" }] },
    };
  });
  const client = createAngelAiMcpClient(
    {
      AGENT_ANGEL_AI_MCP_ENABLED: "true",
      ANGEL_AI_MCP_URL: "https://example.invalid/mcp",
      LUMIEL_ANGEL_AI_MCP_KEY: "test-key",
    },
    mcpFetch.fn,
  );
  const provider = new AngelAiMcpKnowledgeProvider(client);
  const hits = await provider.search("tri tue anh sang");
  assert.equal(hits.length, 1);
  assert.ok(hits[0].source.startsWith("ANGEL AI MCP - "));
  const answer = await provider.askAngel("FUN Kingdom la gi?");
  assert.ok(answer);
  await assert.rejects(
    client.callTool("angel-ai", "cong_cu_khac"),
    /mac dinh REVIEW/,
  );
  const offClient = createAngelAiMcpClient({}, mcpFetch.fn);
  const offProvider = new AngelAiMcpKnowledgeProvider(offClient);
  const fallbackHits = await offProvider.search("urantia");
  assert.ok(fallbackHits.length >= 1);
}
console.log("agent-phase2 angel-ai-mcp: dat");

// Anthropic Building Effective Agents 27/12/2026: routing dung phong,
// so cong cu day du khai bao, cong cu kho dung sai.
{
  const route = (title: string, description = "") =>
    classifyRooms({ title, description, requestedBy: "Tri" });
  assert.ok(route("Huong dan dang ky Fun.Rich").includes("TRI ONBOARDING"));
  assert.ok(route("Lich thien buoi sang").includes("TRI MEDITATION"));
  assert.ok(route("Mo LoveHUB moi").includes("TRI LOVEHUB"));
  assert.deepEqual(route("Viec chung chua ro"), ["TRI STEWARDSHIP"]);
  assert.ok(route("Nghien cuu sach Urantia va hoc bai hoc").length <= 3);

  const tools = listTools();
  assert.ok(tools.length >= 1);
  for (const tool of tools) {
    assert.ok(tool.name && tool.room && tool.description, tool.name);
    assert.ok(["read_only", "draft", "sensitive"].includes(tool.risk));
    assert.ok(tool.inputSchema && typeof tool.inputSchema === "object");
  }
  const draft = executeTool("draft_message", { topic: "gioi thieu" }) as {
    draft: boolean;
    sent: boolean;
  };
  assert.equal(draft.draft, true);
  assert.equal(draft.sent, false);
  assert.throws(() => executeTool("draft_message", {}), /thieu truong/);
  assert.throws(() => executeTool("cong_cu_la", {}), /khong ton tai/);
  const knowledge = executeTool("search_knowledge", {
    query: "urantia",
  }) as { hits: { source?: string }[] };
  assert.ok(knowledge.hits.every((h) => Boolean(h.source)));
}
console.log("agent-phase2 anthropic-patterns: dat");
