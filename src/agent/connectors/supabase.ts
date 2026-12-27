// Client Supabase rieng cua TRI: doc trang thai project va du lieu trong pham vi.
// Khong co ham migration, xoa du lieu, doi RLS hay xac thuc. Mac dinh tat.
// Doc du lieu qua REST bang khoa bi mat phia server, chi bang trong danh sach cho phep.
// Trang thai project qua Management API can token quan tri rieng (tuy chon).

import type { ConnectorId } from "../connectors.ts";
import { ConnectorError } from "../http.ts";
import { BaseConnectorClient, type ConnectorClientConfig } from "./base.ts";

export interface SupabaseClientConfig extends ConnectorClientConfig {
  projectUrl: string;
  allowedTables: string[];
  managementToken?: string;
  projectRef?: string;
}

export class SupabaseClient extends BaseConnectorClient {
  readonly connectorId: ConnectorId = "supabase";
  constructor(private sb: SupabaseClientConfig) {
    super(sb);
  }

  async readTable(table: string, limit = 50): Promise<unknown> {
    await this.gate("read_scoped_data");
    if (!this.sb.allowedTables.includes(table)) {
      throw new ConnectorError(
        `Bang ${table} ngoai danh sach cho phep cua TRI.`,
        "not_allowlisted",
      );
    }
    const capped = Math.min(Math.max(limit, 1), 200);
    return this.requestJson(
      `${this.sb.projectUrl.replace(/\/$/, "")}/rest/v1/${encodeURIComponent(table)}?limit=${capped}`,
      {
        headers: {
          apikey: this.sb.apiKey ?? "",
          authorization: `Bearer ${this.sb.apiKey}`,
        },
      },
    );
  }

  // Suc khoe REST cua project (doc, khong doi gi).
  async getRestHealth(): Promise<unknown> {
    await this.gate("read_schema_health");
    return this.requestJson(
      `${this.sb.projectUrl.replace(/\/$/, "")}/rest/v1/`,
      {
        headers: {
          apikey: this.sb.apiKey ?? "",
          authorization: `Bearer ${this.sb.apiKey}`,
        },
      },
    );
  }

  // Thong tin project qua Management API. Can token rieng, chua co thi bao ro.
  async getProject(): Promise<unknown> {
    await this.gate("read_schema_health");
    if (!this.sb.managementToken || !this.sb.projectRef) {
      throw new ConnectorError(
        "Chua cau hinh token Management API va project ref cho TRI.",
        "missing_credential",
      );
    }
    return this.requestJson(
      `https://api.supabase.com/v1/projects/${encodeURIComponent(this.sb.projectRef)}`,
      { headers: { authorization: `Bearer ${this.sb.managementToken}` } },
    );
  }
}
