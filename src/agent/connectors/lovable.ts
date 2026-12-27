// Client Lovable rieng cua TRI qua MCP chinh thuc cua Lovable.
// Xac minh duoc tu tai lieu trong may: Lovable co MCP server chinh thuc de doc,
// tao, sua va deploy project; ket noi qua trang dang nhap OAuth cua Lovable,
// lan dau chi doc, ghi can cap quyen them. Ten cong cu da biet: list_workspaces,
// list_projects, get_project, list_files, read_file, get_diff, list_edits,
// send_message, deploy_project, set_project_visibility.
// CHUA XAC MINH cho tai khoan rieng cua TRI: dia chi MCP endpoint, cach cap
// token phia server va gioi han goi. Khong bia endpoint: URL va khoa do Tri cau
// hinh sau khi dang nhap OAuth, mac dinh tat. Publish (deploy_project) va doi
// hien thi la nhay cam, khong co duong thuc thi tu dong.

import type { ConnectorId } from "../connectors.ts";
import { McpClient } from "../mcp.ts";
import { BaseConnectorClient, type ConnectorClientConfig } from "./base.ts";

export interface LovableClientConfig extends ConnectorClientConfig {
  mcpUrl?: string; // endpoint MCP Lovable, Tri cau hinh sau OAuth, chua xac minh
  allowedProjectIds: string[];
}

export class LovableClient extends BaseConnectorClient {
  readonly connectorId: ConnectorId = "lovable";
  private mcp: McpClient;

  constructor(private lv: LovableClientConfig) {
    super(lv);
    this.mcp = new McpClient(
      [
        {
          name: "lovable",
          url: lv.mcpUrl ?? "",
          apiKey: lv.apiKey,
          enabled: lv.enabled && !!lv.mcpUrl,
          allowedTools: {
            list_workspaces: "read",
            list_projects: "read",
            get_project: "read",
            list_files: "read",
            read_file: "read",
            get_diff: "read",
            list_edits: "read",
            send_message: "write",
            deploy_project: "sensitive",
            set_project_visibility: "sensitive",
          },
        },
      ],
      { fetchFn: lv.fetchFn, timeoutMs: lv.timeoutMs, auditSink: lv.auditSink },
    );
  }

  private assertProject(projectId: string): void {
    if (
      this.lv.allowedProjectIds.length > 0 &&
      !this.lv.allowedProjectIds.includes(projectId)
    ) {
      throw new Error(
        `Project Lovable ${projectId} ngoai danh sach cho phep cua TRI.`,
      );
    }
  }

  async listProjects(): Promise<unknown> {
    await this.gate("read_project");
    return this.mcp.callTool("lovable", "list_projects");
  }

  async getProject(projectId: string): Promise<unknown> {
    this.assertProject(projectId);
    await this.gate("read_project");
    return this.mcp.callTool("lovable", "get_project", { project_id: projectId });
  }

  async readFile(projectId: string, path: string): Promise<unknown> {
    this.assertProject(projectId);
    await this.gate("read_project");
    return this.mcp.callTool("lovable", "read_file", {
      project_id: projectId,
      path,
    });
  }

  // REVIEW: gui yeu cau sua ban nhap cho Lovable, chi khi co phe duyet con nguoi.
  // Publish production khong nam trong client nay.
  async requestEdit(
    projectId: string,
    message: string,
    approvalId: string,
  ): Promise<unknown> {
    this.assertProject(projectId);
    await this.gate("edit_draft", approvalId);
    return this.mcp.callTool(
      "lovable",
      "send_message",
      { project_id: projectId, message },
      approvalId,
    );
  }
}
