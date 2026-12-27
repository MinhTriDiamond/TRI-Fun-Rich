// MCP hai chieu cho TRI - Triumph trong cong ty TRI.
// 1) TRI MCP server: phoi bay cong cu an toan (doc va soan nhap) qua HTTP JSON-RPC,
//    co xac thuc khoa rieng o tang function. Cong cu nhay cam khong phoi bay.
// 2) MCP client: TRI goi may chu MCP ben ngoai Tri cau hinh, danh sach cho phep
//    ro rang, moi cong cu ngoai qua policy check; cong cu la mac dinh REVIEW va bi chan
//    khi chua co phe duyet. Mac dinh tat.

import { checkPolicy } from "./constitution.ts";
import {
  ConnectorError,
  RateLimiter,
  fetchWithTimeout,
  type AuditSink,
  type FetchFn,
} from "./http.ts";
import { executeTool, listTools } from "./tools.ts";
import { nowUtc, type ActionKind } from "./types.ts";

export const MCP_PROTOCOL_VERSION = "2025-03-26";

export interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcResult(id: JsonRpcRequest["id"], result: unknown) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}
function rpcError(
  id: JsonRpcRequest["id"],
  code: number,
  message: string,
) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

// Chi cong cu doc va soan nhap moi duoc phoi bay ra MCP.
export function listMcpTools() {
  return listTools()
    .filter((t) => t.risk === "read_only" || t.risk === "draft")
    .map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: {
        type: "object",
        properties: Object.fromEntries(
          Object.entries(t.inputSchema).map(([k]) => [k, { type: "string" }]),
        ),
        required: Object.entries(t.inputSchema)
          .filter(([, v]) => v === "string")
          .map(([k]) => k),
      },
    }));
}

export function handleMcpRequest(body: JsonRpcRequest): unknown {
  if (!body || typeof body.method !== "string") {
    return rpcError(body?.id, -32600, "Yeu cau JSON-RPC khong hop le.");
  }
  switch (body.method) {
    case "initialize":
      return rpcResult(body.id, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "tri-triumph-agent", title: "TRI - Triumph", version: "0.2.0" },
      });
    case "notifications/initialized":
      return null; // thong bao, khong tra ket qua
    case "ping":
      return rpcResult(body.id, {});
    case "tools/list":
      return rpcResult(body.id, { tools: listMcpTools() });
    case "tools/call": {
      const name = String(body.params?.name ?? "");
      const args =
        body.params?.arguments &&
        typeof body.params.arguments === "object"
          ? (body.params.arguments as Record<string, unknown>)
          : {};
      const exposed = listMcpTools().some((t) => t.name === name);
      if (!exposed) {
        return rpcError(
          body.id,
          -32602,
          `Cong cu ${name} khong duoc phoi bay qua MCP cua TRI - Triumph.`,
        );
      }
      try {
        const output = executeTool(name, args);
        return rpcResult(body.id, {
          content: [{ type: "text", text: JSON.stringify(output) }],
          structuredContent: output,
          isError: false,
        });
      } catch (err) {
        return rpcResult(body.id, {
          content: [
            {
              type: "text",
              text: err instanceof Error ? err.message : "Loi cong cu.",
            },
          ],
          isError: true,
        });
      }
    }
    default:
      return rpcError(body.id, -32601, `Phuong thuc chua ho tro: ${body.method}`);
  }
}

// --- MCP client: goi may chu MCP ben ngoai trong danh sach cho phep ---

export type McpToolRisk = "read" | "draft" | "write" | "sensitive";

export interface McpServerConfig {
  name: string;
  url: string;
  apiKey?: string;
  enabled: boolean;
  // Danh sach cho phep ro rang: ten cong cu -> muc rui ro Tri da xet.
  allowedTools: Record<string, McpToolRisk>;
}

const RISK_ACTION: Record<McpToolRisk, ActionKind> = {
  read: "read_only",
  draft: "internal_draft",
  write: "production_change",
  sensitive: "production_change",
};

export class McpClient {
  private limiter = new RateLimiter(30, 60_000);
  readonly auditLog: { server: string; tool: string; verdict: string; atUtc: string }[] = [];
  constructor(
    private servers: McpServerConfig[],
    private opts: {
      fetchFn?: FetchFn;
      timeoutMs?: number;
      auditSink?: AuditSink;
    } = {},
  ) {}

  private server(name: string): McpServerConfig {
    const found = this.servers.find((s) => s.name === name);
    if (!found) {
      throw new ConnectorError(
        `May chu MCP ${name} ngoai danh sach cho phep.`,
        "not_allowlisted",
      );
    }
    if (!found.enabled) {
      throw new ConnectorError(
        `May chu MCP ${name} chua duoc Tri bat.`,
        "disabled",
      );
    }
    return found;
  }

  private async rpc(
    server: McpServerConfig,
    method: string,
    params: Record<string, unknown>,
  ): Promise<unknown> {
    const rate = this.limiter.check(server.name);
    if (!rate.allowed) {
      throw new ConnectorError("Vuot gioi han tan suat MCP.", "rate_limited");
    }
    const res = await fetchWithTimeout(
      this.opts.fetchFn ?? fetch,
      server.url,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
          ...(server.apiKey
            ? { authorization: `Bearer ${server.apiKey}` }
            : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
      },
      this.opts.timeoutMs ?? 20_000,
    );
    if (!res.ok) {
      throw new ConnectorError(
        `MCP ${server.name} loi HTTP ${res.status}`,
        "http_error",
        res.status,
      );
    }
    const data = (await res.json()) as {
      result?: unknown;
      error?: { message?: string };
    };
    if (data.error) {
      throw new ConnectorError(
        `MCP ${server.name} tra loi: ${data.error.message ?? "khong ro"}`,
        "http_error",
      );
    }
    return data.result;
  }

  async listRemoteTools(serverName: string): Promise<unknown> {
    const server = this.server(serverName);
    return this.rpc(server, "tools/list", {});
  }

  // Cong cu la (chua khai bao rui ro) mac dinh REVIEW: chan khi chua co phe duyet.
  // Cong cu sensitive luon chan, khong co duong thuc thi tu dong.
  async callTool(
    serverName: string,
    toolName: string,
    args: Record<string, unknown> = {},
    approvalId?: string,
  ): Promise<unknown> {
    const server = this.server(serverName);
    const risk = server.allowedTools[toolName];
    const actionKind = risk ? RISK_ACTION[risk] : "production_change";
    const decision = checkPolicy(actionKind);
    this.auditLog.push({
      server: serverName,
      tool: toolName,
      verdict: decision.verdict,
      atUtc: nowUtc(),
    });
    await this.opts.auditSink?.({
      connector: `mcp:${serverName}`,
      action: toolName,
      verdict: decision.verdict,
      detail: decision.reason,
      atUtc: nowUtc(),
    });
    if (risk === "sensitive") {
      throw new ConnectorError(
        `Cong cu MCP ${toolName} nhay cam: luon can Tri phe duyet rieng, khong thuc thi tu dong.`,
        "approval_required",
      );
    }
    if (decision.verdict !== "ALLOW" && !approvalId) {
      throw new ConnectorError(
        risk
          ? `Cong cu MCP ${toolName} can phe duyet con nguoi truoc (approvalId).`
          : `Cong cu MCP ${toolName} chua khai bao muc rui ro, mac dinh REVIEW va bi chan.`,
        "approval_required",
      );
    }
    return this.rpc(server, "tools/call", { name: toolName, arguments: args });
  }
}
