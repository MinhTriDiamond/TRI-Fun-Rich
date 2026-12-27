# 02 - Kiến trúc và máy trạng thái

## Kiến trúc mục tiêu

TRI CONNECT điều phối Consent, Identity, Attribution, Connection, Budget, Approval, Payment/Reconciliation, Audit/Metrics và Digital Constitution Policy Enforcement. Đây là thành phần phần mềm theo chức năng trong một danh tính TRI, không phải Agent mới, trưởng phòng riêng hay bắt buộc microservice. FUN Profile là nguồn sự thật tài khoản FUN; TRI là nguồn sự thật hoạt động phục vụ; Treasury/nhà cung cấp thanh toán là nguồn xác nhận tiền.

Backend là nơi enforce quyền, ngân sách, trạng thái, idempotency, emergency stop và audit. Frontend chỉ hiển thị/thu yêu cầu. Preview phải cách ly database, credentials, environment và API khỏi production; không secret/dữ liệu thật trong Preview.

## Sáu vòng đời độc lập

1. Outreach: Prospect, Invited, Interested; Declined, Suppressed.
2. Consent: Pending, Granted, Revoked; Expired, Withdrawn.
3. Identity: Registered, Review, Verified; Ineligible, Duplicate Review.
4. Gift: Proposed, Pending, Approved; Rejected, Expired, Cancelled.
5. Payment: Pending, Submitted, Settled; Unknown, Failed, Reversed.
6. Connection: Established, Active, Inactive; Opt-out, Closed.

Mỗi chuyển trạng thái cần actor, lý do, policy decision, idempotency key, thời điểm UTC và bằng chứng. Chuyển không hợp lệ bị DENY ở backend. Retained 7D/30D là đo lường. Gift Delivered chỉ khi Payment Settled, có bằng chứng và reconciliation matched. Rút consent chặn tiếp cận tiếp theo nhưng không xóa lịch sử tài chính/audit cần lưu.

## Capability boundary

Kiến trúc và state machines hiện `SPECIFIED`; phần hiển thị mẫu `LOCAL TESTED`. Chưa có backend Connector, policy enforcement, integration hoặc vận hành thật. Living Palace chỉ được phản ánh sự kiện nghiệp vụ thật đã xác thực; dữ liệu mẫu phải ghi MẪU và không tính thành tích.
