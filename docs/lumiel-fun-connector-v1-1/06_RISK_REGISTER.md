# 06 - Sổ rủi ro

| Rủi ro | Mức | Kiểm soát bắt buộc | Trạng thái |
| --- | --- | --- | --- |
| Prompt Injection đổi quyền/kích hoạt tài chính | Nghiêm trọng | Dữ liệu ngoài không có quyền chỉ thị; backend policy DENY; test | SPECIFIED |
| Hai đề xuất đồng thời vượt ngân sách | Nghiêm trọng | Atomic reservation, ledger, trần backend | SPECIFIED |
| Timeout chuyển hai lần | Nghiêm trọng | Payment idempotency, Unknown, đối soát trước retry | SPECIFIED |
| Đổi ví/số tiền sau duyệt | Nghiêm trọng | Approval binding, duyệt lại | SPECIFIED |
| Preview chạm production | Nghiêm trọng | Cách ly DB/credential/env/API, không secret/dữ liệu thật | Preview mẫu local không backend; chưa Preview Verified |
| Webhook giả/phát lại | Nghiêm trọng | Chữ ký, nonce, event id, schema, replay window | SPECIFIED |
| Giả mạo FUN/TRI lừa quà | Cao | Kênh chính thức, cảnh báo không phí/OTP/private key/seed/chuyển trước, danh tính AI minh bạch | Nội dung trang LOCAL TESTED |
| KPI tăng trưởng sai mục tiêu | Cao | Service Priority, quality metrics, giới hạn quyền/KPI | SPECIFIED |
| Công khai hoàn cảnh người nhận | Cao | Riêng tư mặc định, đồng ý riêng cho câu chuyện công khai | SPECIFIED |
| Chi phí AI mất kiểm soát | Cao | Trần token/request/tool/chi phí ngày, ngân sách 0 chặn trả phí nếu chưa cấp | SPECIFIED |
| Pháp lý/nền tảng đa quốc gia | Cao | Xác minh từng khu vực/phương thức trước mở | Chưa xác minh |
| Idempotency key tái dùng sai nội dung | Cao | Scope/key/request hash, conflict 409, TTL và khóa nghiệp vụ | SPECIFIED |
| Emergency Stop làm quên giao dịch treo | Cao | Scoped stop, vẫn reconciliation/audit/consent withdrawal | SPECIFIED |
| Policy đổi viết lại lịch sử | Cao | Policy version trên decision/approval, hiệu lực tương lai | SPECIFIED |
| Capability bị hiểu quá mức | Cao | Capability Status và bằng chứng theo commit/môi trường | Áp dụng trong gói V1.1 |

Sự cố nghiêm trọng về chi không duyệt, vượt ngân sách, sai người, chuyển trùng, lộ dữ liệu, tiếp cận không quyền hoặc ghi sai Official Connector phải scoped/global stop phù hợp, bảo toàn chứng cứ, đối soát treo và trình Tri. Không tự nâng GATE sau sự cố.
