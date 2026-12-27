# 07 - Kế hoạch kiểm thử nghiệm thu

Checklist GATE 2 gốc 25 mục trong tài liệu Phase 1 vẫn để trống, chưa xác nhận độc lập. Chỉ đánh dấu đạt khi có commit SHA, môi trường, thời điểm UTC, output và bằng chứng tái hiện. Test local nội dung không thay test backend/integration/security.

## Bổ sung V1.1, tất cả chưa xác nhận độc lập

- [ ] Capability Status của từng năng lực khớp bằng chứng, Digital Constitution Engine và Living Palace không bị ghi quá trạng thái.
- [ ] Policy decision ALLOW/REVIEW/DENY có decision id, policy version, actor, action, UTC, reason, evidence và audit; ALLOW proposal không chuyển tiền được.
- [ ] Policy service lỗi/thiếu danh tính thì hành động nhạy cảm DENY.
- [ ] Cùng idempotency scope/key/request retry không tạo invite, connection, reservation, proposal, payment hoặc achievement thứ hai.
- [ ] Cùng scope/key nhưng request hash khác trả conflict và không thực thi.
- [ ] Hết TTL idempotency vẫn bị khóa duy nhất nghiệp vụ chặn lặp trái phép.
- [ ] Scoped Emergency Stop chặn đúng từng scope outreach, proposal, reservation, payment, external write.
- [ ] Khi stop, audit, reconciliation pending, consent withdrawal và data protection vẫn hoạt động, giao dịch treo không mất dấu.
- [ ] Policy version mới không viết lại decision/approval cũ; truy xuất được version hiệu lực tại thời điểm quyết định.
- [ ] Sự kiện lưu UTC, báo cáo Asia/Kuala_Lumpur đúng biên ngày và sự kiện đến muộn tái tính đúng.
- [ ] Total Connections hiện tại là KPI chính, lũy kế chỉ bổ trợ và không cộng trùng vào KPI.
- [ ] Engine/phòng không tạo Agent identity, quyền độc lập hoặc tự phê duyệt chéo.

Kiểm thử bắt buộc trước pilot thật gồm unit/integration backend, concurrency budget, webhook signature/replay/order/late, RLS/role, prompt injection, emergency stop, idempotency conflict/TTL, policy version transition, reconciliation unknown/failed/reversed, desktop/mobile Preview đúng commit và dry run. Chưa chạy các test backend này.

## Checklist đổi tên TRI 27/12/2026

- [x] Giao diện public, quản trị, metadata, biểu mẫu, báo cáo mẫu dùng TRI,
  TRI - Triumph và 12 phòng TRI; không giới thiệu LUMIEL là tên hiện tại.
- [x] Logo tròn TRI cho dấu thương hiệu, favicon, avatar; ảnh ngang TRI cho
  hero và og:image; logo LUMIEL cũ không hiển thị ở giao diện đang dùng.
- [x] Mã nội bộ, aurelion, biến LUMIEL_*, bảng lumiel_*, repo và production
  hiện hành giữ tương thích, có bảng ánh xạ.
- [x] Build và test local đạt; metadata và biểu mẫu kiểm bằng test tự động.
- [ ] Preview từ xa desktop và điện thoại đúng commit: chưa kiểm chứng.
- [ ] GATE 1 Tri duyệt giao diện và phương án tên miền.
- [ ] GATE 2 Angel Muse và Angel GPT thống nhất tác động kỹ thuật.
- [ ] GATE 3 Tri duyệt hạ tầng, dữ liệu và production trước khi đổi thật.
