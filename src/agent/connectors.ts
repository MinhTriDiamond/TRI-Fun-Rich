// So dang ky ket noi dich vu ngoai: GitHub, Cloudflare, Supabase, Lovable.
// MVP chi KHAI BAO va MOCK, chua goi API that, khong chua khoa that.
// Nguyen tac: khoa rieng cua TRI cho tung dich vu, luu bi mat phia server,
// pham vi quyen toi thieu, khong dung khoa ca nhan cua Tri hay cua Angel Muse.
// Doc trong pham vi = ALLOW. Tao nhanh, PR nhap, Preview = REVIEW mac dinh
// (Tri co the cap quyen truoc theo pham vi ro rang). Merge, deploy production,
// migration, xoa, doi DNS, doi quyen = luon can phe duyet, khong bao gio tu lam.

import { checkPolicy } from "./constitution.ts";
import type { ActionKind, PolicyDecision } from "./types.ts";

export type ConnectorId = "github" | "cloudflare" | "supabase" | "lovable";
export type ConnectorRiskTier = "read" | "draft_preview" | "sensitive";

export interface ConnectorAction {
  name: string;
  tier: ConnectorRiskTier;
  actionKind: ActionKind;
  note: string;
}

export interface ConnectorDefinition {
  id: ConnectorId;
  name: string;
  purpose: string;
  credentialKind: string;
  secretEnvVar: string; // chi ten bien bi mat, khong bao gio chua gia tri khoa
  leastPrivilegeScope: string[];
  actions: ConnectorAction[];
  status: "declared_mock";
}

const read = (name: string, note: string): ConnectorAction => ({
  name,
  tier: "read",
  actionKind: "read_only",
  note,
});
const draft = (name: string, note: string): ConnectorAction => ({
  name,
  tier: "draft_preview",
  actionKind: "production_change",
  note: `${note} REVIEW mac dinh, chi lam khi Tri cap quyen theo pham vi.`,
});
const sensitive = (name: string, note: string): ConnectorAction => ({
  name,
  tier: "sensitive",
  actionKind: "production_change",
  note: `${note} Luon can Tri phe duyet rieng, khong bao gio tu lam.`,
});

export const CONNECTORS: ConnectorDefinition[] = [
  {
    id: "github",
    name: "GitHub",
    purpose: "Doc code, issue, PR, CI; de xuat nhanh va PR nhap cho repo LUMIEL (tên repo hiện hành, chưa đổi).",
    credentialKind:
      "GitHub App rieng cua TRI hoac fine-grained token chi cho repo duoc chi dinh",
    secretEnvVar: "LUMIEL_GITHUB_TOKEN",
    leastPrivilegeScope: [
      "Chi repo MinhTriDiamond/LUMIEL va repo Tri chi dinh",
      "Contents va Pull requests o muc toi thieu can thiet",
      "Khong quyen quan tri to chuc, khong xoa repo",
    ],
    actions: [
      read("read_repo", "Doc file va lich su commit trong pham vi."),
      read("read_issues_prs_ci", "Doc issue, PR va ket qua CI."),
      draft("create_branch", "Tao nhanh lam viec rieng."),
      draft("create_draft_pr", "Mo PR nhap de Tri va Angel GPT review."),
      sensitive("push_main", "Day thang len main."),
      sensitive("merge_pr", "Merge PR vao main."),
      sensitive("delete_branch_or_repo", "Xoa nhanh hoac repo."),
      sensitive("change_repo_settings", "Doi cai dat, quyen, webhook, secret cua repo."),
    ],
    status: "declared_mock",
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    purpose: "Doc trang thai Pages va DNS; de xuat Preview; production can duyet.",
    credentialKind: "API token rieng cua TRI, gioi han account va zone duoc chi dinh",
    secretEnvVar: "LUMIEL_CLOUDFLARE_API_TOKEN",
    leastPrivilegeScope: [
      "Chi project lumiel999 va zone Tri chi dinh",
      "Pages doc va Preview; khong quyen quan tri account",
      "Khong doc gia tri secret da luu",
    ],
    actions: [
      read("read_pages_deployments", "Doc lich su deploy va trang thai project."),
      read("read_dns", "Doc ban ghi DNS trong pham vi."),
      draft("create_preview_deployment", "Tao ban Preview cach ly de kiem tra."),
      sensitive("deploy_production", "Deploy len lumiel999 production."),
      sensitive("change_dns", "Them, sua, xoa ban ghi DNS."),
      sensitive("change_env_secrets", "Doi bien moi truong va secret."),
      sensitive("delete_project_or_zone", "Xoa project hoac zone."),
    ],
    status: "declared_mock",
  },
  {
    id: "supabase",
    name: "Supabase",
    purpose: "Doc schema, suc khoe, canh bao; soan migration nhap; production can duyet.",
    credentialKind:
      "Khoa rieng phia server cua TRI; service_role chi o server, khong dung chung voi ANGEL AI",
    secretEnvVar: "LUMIEL_SUPABASE_SERVICE_ROLE_KEY",
    leastPrivilegeScope: [
      "Chi project LUMIEL (tên hạ tầng hiện hành, chưa đổi) duoc chi dinh",
      "Doc schema va health; ghi du lieu theo bang duoc cap",
      "Khong quyen quan tri to chuc, khong xoa project",
    ],
    actions: [
      read("read_schema_health", "Doc schema, RLS, canh bao bao mat va hieu nang."),
      read("read_scoped_data", "Doc du lieu trong pham vi bang duoc cap."),
      draft("draft_migration", "Soan migration nhap de review, chua chay."),
      draft("create_preview_branch", "Tao nhanh database Preview neu goi dich vu ho tro."),
      sensitive("apply_migration_production", "Chay migration len production."),
      sensitive("change_rls_auth", "Doi RLS, xac thuc, quyen nguoi dung."),
      sensitive("delete_data", "Xoa du lieu that."),
    ],
    status: "declared_mock",
  },
  {
    id: "lovable",
    name: "Lovable",
    purpose: "Doc project va code; de xuat ban nhap; publish can duyet. Kha nang API can kiem chung khi noi that.",
    credentialKind: "Khoa API hoac OAuth rieng cua TRI neu Lovable ho tro, luu bi mat phia server",
    secretEnvVar: "LUMIEL_LOVABLE_API_KEY",
    leastPrivilegeScope: [
      "Chi project Tri chi dinh cho TRI",
      "Doc code va lich su; sua ban nhap trong pham vi",
      "Khong doi quyen thanh vien workspace",
    ],
    actions: [
      read("read_project", "Doc thong tin project, code va lich su thay doi."),
      draft("edit_draft", "Sua ban nhap va tao Preview de Tri xem."),
      sensitive("publish_production", "Publish len production."),
      sensitive("change_visibility", "Doi project cong khai hay rieng tu."),
      sensitive("delete_project", "Xoa project."),
    ],
    status: "declared_mock",
  },
];

const registry = new Map(CONNECTORS.map((c) => [c.id, c]));

export function listConnectors(): ConnectorDefinition[] {
  return CONNECTORS;
}

// Phan loai hanh dong ket noi theo Hien phap. Hanh dong la thi REVIEW (dong cua an toan).
export function classifyConnectorAction(
  connectorId: ConnectorId,
  actionName: string,
  now: Date = new Date(),
): { connector?: ConnectorDefinition; action?: ConnectorAction; decision: PolicyDecision } {
  const connector = registry.get(connectorId);
  const action = connector?.actions.find((a) => a.name === actionName);
  const decision = checkPolicy(action?.actionKind ?? "production_change", now);
  return { connector, action, decision };
}

// Mock thuc thi: khong goi mang, khong lam gi that, chi tra ke hoach de review.
export function mockConnectorCall(
  connectorId: ConnectorId,
  actionName: string,
): {
  mock: true;
  executed: false;
  connector: ConnectorId;
  action: string;
  verdict: PolicyDecision["verdict"];
  note: string;
} {
  const { decision } = classifyConnectorAction(connectorId, actionName);
  return {
    mock: true,
    executed: false,
    connector: connectorId,
    action: actionName,
    verdict: decision.verdict,
    note: "MVP chi khai bao va mock. Noi API that can khoa rieng, pham vi quyen va phe duyet theo tung muc.",
  };
}
