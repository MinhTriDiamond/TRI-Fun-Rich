// Client GitHub rieng cua TRI: doc repo/PR/CI, tao nhanh, mo PR nhap (REVIEW).
// Khong co ham merge, push main, xoa hay doi cai dat. Khoa rieng phia server,
// pham vi chi repo Tri chi dinh. Mac dinh tat.

import type { ConnectorId } from "../connectors.ts";
import { BaseConnectorClient, type ConnectorClientConfig } from "./base.ts";

export interface GitHubClientConfig extends ConnectorClientConfig {
  allowedRepos: string[]; // vi du ["MinhTriDiamond/LUMIEL"]
  apiBase?: string;
}

export class GitHubClient extends BaseConnectorClient {
  readonly connectorId: ConnectorId = "github";
  constructor(private gh: GitHubClientConfig) {
    super(gh);
  }

  private assertRepo(repo: string): void {
    if (!this.gh.allowedRepos.includes(repo)) {
      throw new Error(
        `Repo ${repo} ngoai danh sach cho phep cua TRI.`,
      );
    }
  }
  private headers(): Record<string, string> {
    return {
      authorization: `Bearer ${this.gh.apiKey}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "content-type": "application/json",
    };
  }
  private base(): string {
    return (this.gh.apiBase ?? "https://api.github.com").replace(/\/$/, "");
  }

  async getRepo(repo: string): Promise<unknown> {
    await this.gate("read_repo");
    this.assertRepo(repo);
    return this.requestJson(`${this.base()}/repos/${repo}`, {
      headers: this.headers(),
    });
  }

  async listPullRequests(repo: string, state = "open"): Promise<unknown> {
    await this.gate("read_issues_prs_ci");
    this.assertRepo(repo);
    return this.requestJson(
      `${this.base()}/repos/${repo}/pulls?state=${encodeURIComponent(state)}&per_page=20`,
      { headers: this.headers() },
    );
  }

  async listWorkflowRuns(repo: string): Promise<unknown> {
    await this.gate("read_issues_prs_ci");
    this.assertRepo(repo);
    return this.requestJson(
      `${this.base()}/repos/${repo}/actions/runs?per_page=20`,
      { headers: this.headers() },
    );
  }

  // REVIEW: chi chay khi co approvalId cua con nguoi. Khong bao gio tao thang len main.
  async createBranch(
    repo: string,
    branch: string,
    fromBranch: string,
    approvalId: string,
  ): Promise<unknown> {
    this.assertRepo(repo);
    if (branch === "main" || branch === "master") {
      throw new Error("Khong tao hoac ghi de nhanh main.");
    }
    await this.gate("create_branch", approvalId);
    const ref = (await this.requestJson(
      `${this.base()}/repos/${repo}/git/ref/heads/${encodeURIComponent(fromBranch)}`,
      { headers: this.headers() },
    )) as { object?: { sha?: string } };
    if (!ref.object?.sha) throw new Error("Khong doc duoc SHA nhanh goc.");
    return this.requestJson(`${this.base()}/repos/${repo}/git/refs`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: ref.object.sha }),
    });
  }

  // REVIEW: PR luon la ban nhap (draft), merge la viec cua con nguoi.
  async createDraftPullRequest(
    repo: string,
    input: { title: string; head: string; base: string; body: string },
    approvalId: string,
  ): Promise<unknown> {
    this.assertRepo(repo);
    await this.gate("create_draft_pr", approvalId);
    return this.requestJson(`${this.base()}/repos/${repo}/pulls`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({ ...input, draft: true }),
    });
  }
}
