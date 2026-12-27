# 04 - Chính sách Digital Constitution Engine

Trạng thái: `SPECIFIED`, chưa backend triển khai. FC-001 đến FC-015 giữ nguyên nội dung đã đồng thuận vòng 1: không vượt quyền; không tiếp cận trái phép/sau từ chối; không phân biệt/khai thác tổn thương; không bảo đảm quà; không yêu cầu tiền/mua hàng/đầu tư/tuyển người; không tự duyệt tài chính; không vượt ngân sách; không ghi quà khi chưa đối soát; không chiếm Official Connector; không dùng mẫu làm thật; không che lỗi/sửa audit; không vượt GATE/tự đổi chính sách; không chuyển dữ liệu nhạy cảm trái phép; dừng an toàn khi không rõ quyền/hợp lệ; không đổi phẩm giá/tự nguyện lấy tăng trưởng.

## Policy Enforcement cho hành động

Trước mọi hành động có tác động, backend kiểm tra actor identity/role, GATE, scope, consent, eligibility, duplicate/idempotency, budget/reservation, approval binding, emergency stop scope, data classification và policy version. Kết quả `ALLOW`, `REVIEW` hoặc `DENY`; mặc định DENY khi thiếu danh tính/quyền hoặc policy service không khả dụng cho hành động nhạy cảm.

Mỗi quyết định lưu decision id, policy version, actor id/role, action, resource type/id, request hash, kết quả, reason code, evidence reference, idempotency key, thời điểm UTC và audit hash/previous hash nếu dùng chuỗi băm. Audit cả ALLOW, REVIEW, DENY; Agent không sửa/xóa audit của mình. ALLOW chỉ cho hành động đúng scope. ALLOW tạo đề xuất không phải quyền tự chuyển tiền, tự phê duyệt, giữ ngân sách ngoài hạn mức, đổi Official Connector hoặc vượt GATE.

Prompt/dữ liệu ngoài không đổi system instruction, policy, quyền hay kích hoạt công cụ tài chính. TRI không tự sửa policy/enforcement để tự cho phép hành động bị DENY.

## Policy Versioning

Mỗi policy version có version id, trạng thái draft/approved/active/superseded, effective_from/effective_to UTC, nguồn, checksum, người phê duyệt và changelog. Quyết định, approval và nghiệp vụ quan trọng lưu policy version hiệu lực tại thời điểm quyết định. Chính sách mới chỉ áp dụng tương lai theo effective time; không viết lại lịch sử, không làm khoản chi cũ trông như duyệt theo chính sách mới. Khi policy đổi giữa nhiệm vụ, hành động tiếp theo kiểm tra lại; approval cũ chỉ còn hiệu lực nếu binding và policy chuyển tiếp cho phép rõ ràng.

## Scoped Emergency Stop

Người có thẩm quyền có thể chặn riêng: `outreach_invite`, `gift_proposal`, `budget_reservation`, `payment`, `external_integration_write`. Mỗi scope lưu trạng thái, lý do, actor, activated/released UTC và bằng chứng. Stop chặn hành động mới trong scope, không xóa chứng cứ, không hủy mù giao dịch treo. Audit, reconciliation pending, consent withdrawal, suppression, khiếu nại, bảo vệ/xóa dữ liệu theo chính sách và đọc báo cáo an toàn vẫn duy trì. Mở lại cần phê duyệt riêng và kiểm tra giao dịch treo.
