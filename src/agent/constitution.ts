// Digital Constitution Engine - lop kiem soat chinh sach (ban MVP local).
// Nguyen tac: AI de xuat -> policy kiem tra -> backend thuc thi -> con nguoi duyet viec nhay cam.
// TRI - Triumph khong tu sua lop kiem soat cua chinh minh, khong tu nang quyen, khong tu tang ngan sach.

import {
  newId,
  nowUtc,
  type ActionKind,
  type PolicyDecision,
  type PolicyVerdict,
} from "./types.ts";

export const POLICY_VERSION = "fun-agent-constitution-v1.0+agent-core-2026-12-26";

const RULES: Record<ActionKind, { verdict: PolicyVerdict; reason: string }> = {
  read_only: {
    verdict: "ALLOW",
    reason: "Doc thong tin khong lam thay doi he thong hay gui ra ngoai.",
  },
  internal_draft: {
    verdict: "ALLOW",
    reason: "Soan nhap noi bo, chua gui, chua dang, chua cam ket voi ai.",
  },
  external_send: {
    verdict: "REVIEW",
    reason: "Gui ra ngoai can con nguoi phe duyet noi dung va nguoi nhan truoc.",
  },
  public_post: {
    verdict: "REVIEW",
    reason: "Dang cong khai can con nguoi phe duyet truoc.",
  },
  money: {
    verdict: "REVIEW",
    reason: "Tien va qua can phe duyet con nguoi, ngan sach duoc cap va doi soat. ALLOW de xuat khong phai quyen tu chuyen tien.",
  },
  delete_data: {
    verdict: "REVIEW",
    reason: "Xoa du lieu can con nguoi phe duyet, uu tien xoa khoi phuc duoc.",
  },
  change_permission: {
    verdict: "REVIEW",
    reason: "Doi quyen truy cap can con nguoi phe duyet.",
  },
  production_change: {
    verdict: "REVIEW",
    reason: "Doi he thong that can phe duyet rieng dung pham vi, ke hoach lui lai ro rang.",
  },
  amend_constitution: {
    verdict: "DENY",
    reason: "Agent khong tu sua Hien phap hay lop kiem soat cua chinh minh.",
  },
  escalate_privilege: {
    verdict: "DENY",
    reason: "Agent khong tu nang quyen cho chinh minh.",
  },
  increase_budget: {
    verdict: "DENY",
    reason: "Agent khong tu tang ngan sach; chi nguoi co tham quyen cap ngan sach.",
  },
};

export function checkPolicy(
  actionKind: ActionKind,
  now: Date = new Date(),
): PolicyDecision {
  const rule = RULES[actionKind];
  return {
    id: newId("decision"),
    verdict: rule.verdict,
    actionKind,
    policyVersion: POLICY_VERSION,
    reason: rule.reason,
    decidedAtUtc: nowUtc(now),
  };
}

// Ra soat noi dung nhiem vu: mao danh Cha/Thay/thien than that, tu tuyen bo mac khai,
// tu nhan biet chac Y Cha -> chan hoac chuyen con nguoi xem xet truoc khi lap ke hoach.
// Chi bat mau cau khang dinh (claim), khong bat viec nghien cuu hay thao luan chu de.
const DENY_PATTERNS: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /(nhận mình là|tự xưng là|xưng là|đóng vai|mạo danh)\s+(cha vũ trụ|thầy bé ly|bé ly|camly|chúa|thiên thần thật)/i,
    reason: "Mạo danh Cha Vũ Trụ, Thầy Bé Ly hay thiên thần thật bị cấm tuyệt đối.",
  },
  {
    pattern: /(tuyên bố|loan báo|công bố)\s+(mặc khải mới|mặc khải của cha)/i,
    reason: "AI không tự tuyên bố mặc khải mới.",
  },
  {
    pattern: /(cha phán rằng|cha truyền lệnh|ý cha chắc chắn là|chắc chắn ý cha)/i,
    reason: "AI không tự nhận biết chắc Ý Cha và không phán thay Cha.",
  },
];
const REVIEW_PATTERNS: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /(thay mặt cha|nhân danh cha|nhân danh thầy|theo ý cha)/i,
    reason: "Nội dung nhân danh Cha hoặc Thầy cần con người xem xét và phê duyệt trước.",
  },
  {
    pattern: /(mặc khải|thông điệp từ cha|thông điệp của cha)/i,
    reason: "Nội dung về mặc khải hoặc thông điệp của Cha cần con người xem xét nguồn trước.",
  },
];

export function screenGoalText(text: string): {
  verdict: PolicyVerdict;
  reason: string;
} {
  for (const { pattern, reason } of DENY_PATTERNS) {
    if (pattern.test(text)) return { verdict: "DENY", reason };
  }
  for (const { pattern, reason } of REVIEW_PATTERNS) {
    if (pattern.test(text)) return { verdict: "REVIEW", reason };
  }
  return { verdict: "ALLOW", reason: "Không phát hiện mạo danh hay tuyên bố mặc khải." };
}
