// Cloudflare Pages Function: POST /api/mcp - TRI - Triumph MCP server qua HTTP JSON-RPC.
// Ten bien moi truong LUMIEL_* giu nguyen de tuong thich cau hinh lich su.
// Mac dinh tat: chi chay khi LUMIEL_MCP_ENABLED=true va co khoa rieng dung.
// Chi phoi bay cong cu doc va soan nhap; cong cu nhay cam khong phoi bay.

import { handleMcpRequest, type JsonRpcRequest } from "../../src/agent/mcp.ts";

export interface McpEnv {
  LUMIEL_MCP_ENABLED?: string;
  LUMIEL_MCP_API_KEY?: string;
}

const MAX_BODY_BYTES = 16_384;

export async function handleMcpHttp(
  request: Request,
  env: McpEnv,
): Promise<Response> {
  if (env.LUMIEL_MCP_ENABLED !== "true" || !env.LUMIEL_MCP_API_KEY) {
    return Response.json(
      { ok: false, error: "MCP cua TRI - Triumph chua duoc bat." },
      { status: 503 },
    );
  }
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  if (!token || token !== env.LUMIEL_MCP_API_KEY) {
    return Response.json(
      { ok: false, error: "Khoa MCP khong hop le." },
      { status: 401 },
    );
  }
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return Response.json(
      { ok: false, error: "Noi dung gui qua lon." },
      { status: 413 },
    );
  }
  let body: JsonRpcRequest;
  try {
    body = (await request.json()) as JsonRpcRequest;
  } catch {
    return Response.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "JSON khong hop le." } },
      { status: 400 },
    );
  }
  const result = handleMcpRequest(body);
  if (result === null) return new Response(null, { status: 202 });
  return Response.json(result);
}

export async function onRequestPost(context: {
  request: Request;
  env: McpEnv;
}): Promise<Response> {
  return handleMcpHttp(context.request, context.env);
}

export async function onRequest(context: {
  request: Request;
  env: McpEnv;
}): Promise<Response> {
  if (context.request.method !== "POST") {
    return Response.json(
      { ok: false, error: "Chi ho tro POST." },
      { status: 405 },
    );
  }
  return onRequestPost(context);
}
