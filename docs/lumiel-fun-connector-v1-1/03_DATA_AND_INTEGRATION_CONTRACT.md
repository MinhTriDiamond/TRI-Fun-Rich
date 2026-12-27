# 03 - Dữ liệu và hợp đồng tích hợp

## Mô hình dữ liệu nháp

SQL review tại `../../database/review/connector-phase1-draft.sql` gồm campaign, invite, connection, gift, event, daily metrics, suppression, program round, consent, attribution, membership, budget ledger/reservation, approval, payment attempt, reconciliation, integration event, policy version/decision, idempotency key và emergency stop scope. Đây là `SPECIFIED`, chưa chạy migration/database thử, không áp production. Khi thiết kế thật phải đối chiếu schema hiện có để tránh bảng trùng.

Thời điểm sự kiện gốc lưu UTC bằng timestamptz; báo cáo chuyển Asia/Kuala_Lumpur. Tiền VNĐ dùng bigint nguyên. Mã mời, suppression và recipient fingerprint lưu băm khi có thể. Không lưu mật khẩu, OTP, private key, seed phrase. Dữ liệu cá nhân tối thiểu hóa, giới hạn mục đích, có retention/deletion/consent withdrawal; hồ sơ tài chính tách chăm sóc/marketing; không công khai hoàn cảnh nếu chưa đồng ý riêng.

## Integration Contract đề xuất

Sự kiện: `fun.user.registered`, `fun.user.verified`, `fun.consent.granted`, `fun.consent.revoked`, `fun.learning.completed`, `fun.activity.qualified`, `treasury.payment.settled`, `treasury.payment.reversed`. Chưa xác nhận API/webhook Fun.Rich tồn tại.

Mỗi sự kiện cần external event id duy nhất, source, occurred_at UTC, received_at UTC, schema version, chữ ký/xác thực, replay nonce, payload tối thiểu và processing status. Backend xử lý trùng, sai thứ tự, đến muộn và tái tính metric. Webhook giả/phát lại bị DENY. TRI không tự xác nhận tài khoản chỉ từ email/dữ liệu người nhập.

## System-wide Idempotency

Mọi nghiệp vụ có tác động phải idempotent: invite, connection, consent, attribution, campaign membership, budget reservation/ledger, gift proposal, approval, payment attempt, reconciliation, integration event và dashboard achievement. Retry kỹ thuật dùng cùng idempotency key và cùng request hash để nhận lại kết quả cũ; nghiệp vụ mới phải dùng key mới và vẫn qua kiểm tra trùng nghiệp vụ.

Khóa gồm `scope` theo loại hành động/chương trình, `idempotency_key` do client/backend tạo duy nhất trong scope, `request_hash`, actor, resource, trạng thái processing/completed/failed, response reference, created/expires UTC. TTL tối thiểu bao phủ cửa sổ retry và đối soát của nghiệp vụ; bản ghi tài chính/audit giữ theo retention dài hơn TTL khóa vận hành. Cùng scope/key nhưng request hash khác trả conflict 409, không thực thi. Đang processing trả trạng thái chờ/409 theo hợp đồng API, không tạo bản ghi thứ hai. Hết TTL không tự cho phép lặp nghiệp vụ đã có khóa duy nhất nghiệp vụ như FUN User ID, connection/program round, external event id hoặc payment logical id.
