// Chay thu TRI Agent Core o local bang Mock Provider: khong khoa, khong ton tien.
// Dung: npx tsx scripts/agent-demo.mts
//       npx tsx scripts/agent-demo.mts "Gui tin gioi thieu"  (se dung cho phe duyet)
import { InMemoryStore } from "../src/agent/memory.ts";
import { MockProvider } from "../src/agent/model-gateway.ts";
import { AgentRuntime } from "../src/agent/runtime.ts";

const title = process.argv[2] ?? "Bao cao trang thai";
const store = new InMemoryStore();
const runtime = new AgentRuntime({ store, provider: new MockProvider() });
const run = await runtime.run({
  title,
  description: title.toLowerCase().includes("gui")
    ? "Soan va gui tin cho nguoi moi"
    : "Doc trang thai cong ty va 12 phong chuc nang",
  requestedBy: "Tri",
});
console.log(JSON.stringify(run, null, 2));
console.log("Nhat ky kiem toan:");
for (const e of await store.listAudit(run.id)) {
  console.log(`- ${e.type}: ${e.detail}`);
}
const approvals = await store.listApprovals("pending");
if (approvals.length) {
  console.log(`Dang cho phe duyet con nguoi: ${approvals.length} yeu cau.`);
}
