// Xac thuc quan tri cho Agent API phia server.
// Kiem tra Supabase JWT bang cach goi auth endpoint /auth/v1/user (fetch tiem duoc khi test),
// chi tai khoan trong danh sach cho phep (bien moi truong) moi chay duoc.
// Khong tu giai ma JWT o client, khong tin email do client gui len.

import { ConnectorError, fetchWithTimeout, type FetchFn } from "./http.ts";

export interface AdminAuthEnv {
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  AGENT_ADMIN_EMAILS?: string; // danh sach email quan tri, cach nhau dau phay
  AGENT_ADMIN_USER_IDS?: string; // danh sach user id quan tri, cach nhau dau phay
}

export interface AdminIdentity {
  userId: string;
  email: string;
}

function parseList(value?: string): string[] {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function verifyAdminRequest(
  request: Request,
  env: AdminAuthEnv,
  fetchFn: FetchFn = fetch,
  timeoutMs = 10_000,
): Promise<AdminIdentity> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  if (!token) {
    throw new ConnectorError(
      "Thieu token dang nhap quan tri.",
      "missing_credential",
      401,
    );
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new ConnectorError(
      "Chua cau hinh SUPABASE_URL va SUPABASE_ANON_KEY phia server de xac thuc.",
      "disabled",
      503,
    );
  }
  const allowedEmails = parseList(env.AGENT_ADMIN_EMAILS);
  const allowedIds = parseList(env.AGENT_ADMIN_USER_IDS);
  if (allowedEmails.length === 0 && allowedIds.length === 0) {
    throw new ConnectorError(
      "Chua khai bao danh sach quan tri (AGENT_ADMIN_EMAILS hoac AGENT_ADMIN_USER_IDS).",
      "disabled",
      503,
    );
  }
  const res = await fetchWithTimeout(
    fetchFn,
    `${env.SUPABASE_URL.replace(/\/$/, "")}/auth/v1/user`,
    {
      method: "GET",
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        authorization: `Bearer ${token}`,
      },
    },
    timeoutMs,
  );
  if (!res.ok) {
    throw new ConnectorError(
      "Token dang nhap khong hop le hoac da het han.",
      "missing_credential",
      401,
    );
  }
  const user = (await res.json().catch(() => null)) as {
    id?: string;
    email?: string;
  } | null;
  if (!user?.id) {
    throw new ConnectorError(
      "Khong doc duoc danh tinh quan tri tu Supabase Auth.",
      "invalid_response",
      401,
    );
  }
  const email = (user.email ?? "").toLowerCase();
  if (!allowedIds.includes(user.id.toLowerCase()) && !allowedEmails.includes(email)) {
    throw new ConnectorError(
      "Tai khoan nay khong nam trong danh sach quan tri TRI.",
      "policy_denied",
      403,
    );
  }
  return { userId: user.id, email };
}
