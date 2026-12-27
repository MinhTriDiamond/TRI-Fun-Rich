# 10 - Thay đổi và bàn giao V1.1

## Thay đổi vòng đồng thuận 2

- Thêm Capability Status sáu mức và ma trận năng lực, đặc biệt Digital Constitution Engine `SPECIFIED`, Living Palace không chứng minh Connector operational.
- Khóa Policy Enforcement backend với decision id, policy version, actor, action, UTC, reason, evidence, ALLOW/REVIEW/DENY và audit; ALLOW proposal không phải quyền chuyển tiền.
- Mở rộng idempotency toàn hệ thống với scope/key/request hash/TTL/conflict và phân biệt retry kỹ thuật với nghiệp vụ mới.
- Thêm Scoped Emergency Stop năm scope, vẫn duy trì audit, reconciliation pending, consent withdrawal và data protection.
- Thêm Policy Versioning, không viết lại lịch sử.
- Dashboard giữ 8 KPI, Total Connections hiện tại, lũy kế bổ trợ; event UTC, báo cáo Asia/Kuala_Lumpur.
- Ghi engines là thành phần phần mềm chức năng, không Agent mới/không bắt buộc microservice.
- Tạo gói 10 nhóm tài liệu, đối chiếu nguyên tắc liên quan V5.1/V2.3.1 và ghi giới hạn/xung đột cần GATE 3.
- Cập nhật admin mẫu và SQL nháp cho capability, policy decision, scoped stop, idempotency, policy version; cập nhật connector tests.

## Ma trận đồng thuận

Đồng thuận nguyên tắc: sứ mệnh, một danh tính, ba attribution, 8 KPI, outreach/consent/service priority, identity/fraud, budget/approval/payment, integration contract, privacy/access, sáu state machines, Digital Constitution policies, risk/audit, acceptance, Pilot 001, GATE 0-4 và năm nội dung khóa vòng 2. Chưa đồng thuận/kiểm chứng triển khai backend, API Fun.Rich, SQL chạy thật, pháp lý, ngân sách/nguồn quỹ/phương thức, Preview/CI/ảnh và kiểm toán độc lập.

## File và commit

Gói tài liệu ở `docs/lumiel-fun-connector-v1-1/`. File liên quan cập nhật: `public/connect-admin.html`, `database/review/connector-phase1-draft.sql`, `tests/connector.mts`, tài liệu Phase 1 nếu có ghi chú trỏ gói V1.1. Bản sao local không có `.git`; không có commit SHA mới cho V1.1. `LOCAL-COMMIT.txt` ghi commit cũ `3816ea6650868c885865ad595483e875d9dee95c`, không đại diện V1.1 và giữ nguyên để không ghi sai.

## Chưa triển khai/kiểm chứng

Chưa backend policy/idempotency/emergency stop, database migration thử, API/webhook Fun.Rich, Treasury/payment, RLS role thật, Preview URL/PR/CI, ảnh desktop/mobile, kiểm toán độc lập, pháp lý khu vực, nguồn quỹ/người duyệt/người chuyển/phương thức. GATE 1 chờ Tri, GATE 2 chưa PASS, GATE 3/4 chưa phê duyệt. Không giao Codex cho tới khi Tri giao việc và gói được phê duyệt đúng phạm vi.
