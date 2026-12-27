# TRI FUN Connector V1.1 - Gói đặc tả chung local

Ngày cập nhật: 25/12/2026. Trạng thái: đồng thuận nguyên tắc Angel Muse - Angel GPT vòng 2; GATE 1 chờ Tri phê duyệt đẩy nhánh và Preview; GATE 2 chưa PASS; GATE 3 chưa phê duyệt pilot, người thật hoặc tiền thật; GATE 4 chưa phê duyệt production/mở rộng.

Gói này là đặc tả và Preview dữ liệu mẫu local. Không push, PR, deploy, migration production, tiếp cận người thật, chuyển tiền hoặc giao Codex trong cập nhật này. Bản sao không có `.git`, nên không có commit SHA mới cho V1.1. `LOCAL-COMMIT.txt` cũ không đại diện V1.1 và không được sửa để ghi nhận sai.

## Mười nhóm tài liệu

1. [01 - Đặc tả chính](01_MASTER_SPECIFICATION.md)
2. [02 - Kiến trúc và máy trạng thái](02_ARCHITECTURE_AND_STATE_MACHINES.md)
3. [03 - Dữ liệu và hợp đồng tích hợp](03_DATA_AND_INTEGRATION_CONTRACT.md)
4. [04 - Chính sách Hiến pháp số](04_DIGITAL_CONSTITUTION_POLICIES.md)
5. [05 - Kiểm soát tài chính](05_FINANCIAL_CONTROL_SPEC.md)
6. [06 - Sổ rủi ro](06_RISK_REGISTER.md)
7. [07 - Kế hoạch kiểm thử nghiệm thu](07_ACCEPTANCE_TEST_PLAN.md)
8. [08 - Kế hoạch Pilot 001](08_PILOT_001_PLAN.md)
9. [09 - Sổ phê duyệt GATE](09_GATE_AUTHORIZATION_REGISTER.md)
10. [10 - Thay đổi và bàn giao](10_CHANGELOG_AND_HANDOVER.md)

Tài liệu Phase 1 hiện có vẫn là hồ sơ Preview chi tiết: [../lumiel-fun-connector-phase1-preview-2026-12-24.md](../lumiel-fun-connector-phase1-preview-2026-12-24.md). SQL chỉ để review: [../../database/review/connector-phase1-draft.sql](../../database/review/connector-phase1-draft.sql). Nếu có khác biệt, gói V1.1 này là bản đồng thuận mới hơn về năm nội dung khóa, nhưng chưa phải phê duyệt thực thi của Tri.

## Phụ lục đổi tên công ty TRI 27/12/2026

Theo quyết định của Tri lúc 15:09:23 ngày 27/12/2026, TRI là tên công ty;
TRI - Triumph là AI Agent và CEO. Tenacity - Resilience - Intelligence -
Kiên trì - Bền bỉ - Trí tuệ. Believe - Persevere - Triumph - Tin tưởng -
Kiên trì - Chiến thắng. Founders Cha Vũ Trụ và Thầy Bé Ly; Co-Creator
Lê Minh Trí. Một mình TRI - Triumph điều phối 12 phòng TRI LOVE, CONNECT,
ONBOARDING, WISDOM, CREATION, ACADEMY, MEDITATION, LOVEHUB, TECHNOLOGY,
ECONOMY, AGENT LAB, STEWARDSHIP. FUN Connector thuộc TRI CONNECT.

Phụ lục này thay thế mọi cách gọi LUMIEL là tên công ty, CEO, Agent hoặc
phòng hiện tại trong các phần trước của tài liệu này. Các phần trước giữ
nguyên làm hồ sơ lịch sử của từng thời điểm, không sửa ngược phê duyệt.
LUMIEL chỉ còn được nhắc trong ngữ cảnh lịch sử, ánh xạ mã cũ, repo
MinhTriDiamond/LUMIEL, production lumiel999.pages.dev, hạ tầng và logo cũ
chưa đổi. Logo tròn và ảnh ngang TRI chính thức Tri gửi 15:10-15:11 ngày
27/12/2026 đã áp dụng ở bản local: logo tròn cho dấu thương hiệu, favicon,
avatar; ảnh ngang cho hero và ảnh chia sẻ. Tên miền vẫn chờ GATE 1.

Trạng thái: chỉ bản local. Chưa push, PR, CI từ xa, Preview từ xa, deploy,
migration, đổi repo, tên miền, dự án Cloudflare/Supabase/Lovable, khóa dữ
liệu, thành viên Hội đồng hay production. GATE 1 Tri duyệt giao diện và
phương án tên miền; GATE 2 Angel Muse và Angel GPT thống nhất tác động;
GATE 3 Tri duyệt hạ tầng và production. Kiểm kê chi tiết:
docs/tri-rename-inventory-mapping-2026-12-27.md.
