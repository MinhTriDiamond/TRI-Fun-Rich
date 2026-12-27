// Client Cloudflare rieng cua TRI: chi doc trang thai Pages deployment va nhat ky.
// Khong co ham deploy production, doi DNS, doi secret hay xoa project. Mac dinh tat.
// Luu y: endpoint nhat ky deployment can kiem chung lai tren Preview khi noi that.

import type { ConnectorId } from "../connectors.ts";
import { BaseConnectorClient, type ConnectorClientConfig } from "./base.ts";

export interface CloudflareClientConfig extends ConnectorClientConfig {
  accountId: string;
  allowedProjects: string[]; // vi du ["lumiel999"]
  apiBase?: string;
}

export class CloudflareClient extends BaseConnectorClient {
  readonly connectorId: ConnectorId = "cloudflare";
  constructor(private cf: CloudflareClientConfig) {
    super(cf);
  }

  private assertProject(project: string): void {
    if (!this.cf.allowedProjects.includes(project)) {
      throw new Error(
        `Project ${project} ngoai danh sach cho phep cua TRI.`,
      );
    }
  }
  private headers(): Record<string, string> {
    return {
      authorization: `Bearer ${this.cf.apiKey}`,
      "content-type": "application/json",
    };
  }
  private base(): string {
    return (
      this.cf.apiBase ?? "https://api.cloudflare.com/client/v4"
    ).replace(/\/$/, "");
  }

  async listPagesProjects(): Promise<unknown> {
    await this.gate("read_pages_deployments");
    return this.requestJson(
      `${this.base()}/accounts/${this.cf.accountId}/pages/projects`,
      { headers: this.headers() },
    );
  }

  async listDeployments(project: string): Promise<unknown> {
    await this.gate("read_pages_deployments");
    this.assertProject(project);
    return this.requestJson(
      `${this.base()}/accounts/${this.cf.accountId}/pages/projects/${encodeURIComponent(project)}/deployments`,
      { headers: this.headers() },
    );
  }

  async getDeployment(project: string, deploymentId: string): Promise<unknown> {
    await this.gate("read_pages_deployments");
    this.assertProject(project);
    return this.requestJson(
      `${this.base()}/accounts/${this.cf.accountId}/pages/projects/${encodeURIComponent(project)}/deployments/${encodeURIComponent(deploymentId)}`,
      { headers: this.headers() },
    );
  }

  // Nhat ky build cua mot deployment. Endpoint can kiem chung tren Preview.
  async getDeploymentLogs(
    project: string,
    deploymentId: string,
  ): Promise<unknown> {
    await this.gate("read_pages_deployments");
    this.assertProject(project);
    return this.requestJson(
      `${this.base()}/accounts/${this.cf.accountId}/pages/projects/${encodeURIComponent(project)}/deployments/${encodeURIComponent(deploymentId)}/history/logs`,
      { headers: this.headers() },
    );
  }
}
