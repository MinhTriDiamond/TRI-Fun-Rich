# TRI Brain Layer 2A - Real AI Foundation - Bằng chứng 28/12/2026

Minh Trí phê duyệt Layer 2A lúc 08:55 ngày 28/12/2026. Ngân sách mô
hình 0 USD, Mock Provider, Preview cách ly, production `tri.fun.rich`
giữ UI ONLY. Không khóa mô hình thật, không chi tiền, không tạo tài
nguyên trả phí, không dữ liệu thật, không merge, không production
chat, không Agent Run, MCP, Connector, gửi tin, quà hay tài chính.

Layer 1.1 đã đạt PASS WITH CONDITIONS trong phạm vi Mock. System
Instructions đã bỏ slogan phụ ngừng sử dụng, chỉ giữ slogan chính thức
duy nhất TENACITY · RESILIENCE · INTELLIGENCE -
KIÊN TRÌ · BỀN BỈ · TRÍ TUỆ.

## 1. Real Auth và Cloudflare Access

- Mã xác minh JWT Cloudflare Access RS256 bằng JWKS: chữ ký, issuer
  team domain, audience ứng dụng, hết hạn, nbf, subject, email và
  allowlist Minh Trí cùng tài khoản được chỉ định.
- Header danh tính đơn thuần không được tin cậy. Thiếu cấu hình,
  JWKS, chữ ký sai, hết hạn hoặc ngoài allowlist đều Fail Closed.
- Thiết kế vận hành: Preview riêng tư sau Cloudflare Access, chính
  sách chỉ tài khoản được chỉ định, secret và binding tách production.
- Chưa tạo ứng dụng Access, chính sách, secret hay tài nguyên trả phí
  trong Layer 2A. Kích hoạt thật cần cấu hình tài khoản và kiểm chứng
  trực tiếp trước Layer 2B.

## 2. Durable Cost Governor

- `TriBrainDurableStateCore` là lõi trạng thái cho một Durable Object:
  mọi mutation nối tiếp và ghi bền vững trước khi trả kết quả.
- Một nguồn quyết định ngân sách duy nhất. Supabase chỉ sổ đối soát,
  Cloudflare AI Gateway chỉ van bảo vệ bổ sung.
- Chi phí thực tế đã phát sinh luôn được ghi, kể cả vượt khoản giữ
  hoặc vượt trần ngày, tháng. Vượt trần đánh dấu cap breached và dừng
  mọi reservation tiếp theo.
- Kiểm thử restart khôi phục trạng thái, reservation trùng và số tiền
  không hợp lệ bị từ chối, uncertain không tự giải phóng.
- Chưa provision Durable Object namespace hay binding. File cấu hình
  mẫu `wrangler.layer2a.example.toml` chỉ để rà soát, không tự áp dụng.

## 3. Audit Store và Idempotency bền vững

- Audit SHA-256 hash chain tính lại từng bản ghi, checkpoint ký
  HMAC-SHA256 phát hiện cắt bỏ phần cuối chuỗi.
- Metadata chuẩn hóa allowlist và mã nội bộ; nội dung tự do từ request
  bị thay bằng `redacted-unsafe-metadata`, không lưu hội thoại.
- Idempotency lưu digest, phân vùng người dùng, trạng thái executing,
  pending-reconciliation và completed. TTL chỉ xóa completed; bản ghi
  đang thực thi hoặc chờ đối soát không bị xóa vì hết TTL.
- Quyền store khi kích hoạt: ứng dụng chỉ INSERT và SELECT theo thẩm
  quyền, không UPDATE hoặc DELETE trái thẩm quyền.

## 4. Emergency Stop và SSE cleanup

- Emergency Stop bền vững trong Durable State, đăng ký hủy chủ động
  lượt đang chạy, kiểm tra tại tiếp nhận, trước provider, trước chunk
  và sau khi nhận chunk trước khi phát xuống trình duyệt.
- Không phát thêm nội dung sau khi xác nhận dừng hoặc thu hồi quyền.
- SSE phân biệt done, cancelled, error và settlement. Cleanup có giới
  hạn thời gian, abort upstream, provider không tuân AbortSignal vẫn
  kết thúc SSE trong giới hạn, settlement pending và giữ concurrency
  slot tới khi provider iterator thật sự kết thúc.

## 5. System Instructions chính thức ngữ cảnh Layer 2

- Bản `tri-system-instructions-v4-2026-12-28`, SHA-256
  `e90285c09b158396917f15509b96142d5805f29cd0a115f9156d75c1e41601dc`.
- Năm lớp, tiếng Việt đầy đủ dấu, mười hai phòng, ranh giới danh tính,
  Urantia kèm nguồn, Layer 2A Mock ngân sách 0 USD, Layer 2B chỉ mở
  sau kiểm toán và phê duyệt riêng.
- Trạng thái bản ứng viên chính thức chờ Minh Trí phê duyệt riêng
  trước Layer 2B; phê duyệt Layer 2A không tự phê duyệt gọi mô hình.

## 6. Provider Adapter Muse Spark và Cloudflare AI Gateway

- Adapter một mô hình Muse Spark, không fallback tự động, khóa mặc
  định. Chỉ mở khi đồng thời có phê duyệt nhà cung cấp, ngân sách,
  khóa phía máy chủ, model ID đã xác minh từ quyền tài khoản và
  endpoint HTTPS.
- Giới hạn pilot input 8.000 token, output 2.000 token, một lượt đồng
  thời, retry tắt, Wonder, công cụ, MCP, Connector, quà và tài chính
  khóa.
- Kiểm chứng cấu hình Cloudflare AI Gateway: Gateway Authentication
  bật, cache hội thoại và công khai tắt pilot, payload logging tắt,
  metadata tối thiểu, retry và fallback tự động tắt, Unified Billing
  chưa phép, production gateway chưa kích hoạt, provider và model
  allowlist bắt buộc, headers không log payload, không cache, tối đa
  một attempt.
- Chưa tạo AI Gateway, Custom Provider, khóa hay kết nối thật. Kiểm
  chứng Custom Provider với Muse và quyền model thuộc cổng Layer 2B.

## Kiểm thử

- `tests/brain-layer2a.mts`: Access JWT hợp lệ, giả mạo, hết hạn,
  ngoài allowlist; Durable restart, vượt trần, checkpoint cắt chuỗi,
  metadata an toàn, Idempotency pending qua TTL, Emergency Stop bền
  vững và sau chunk, SSE cleanup provider không tuân AbortSignal,
  Muse Adapter khóa và một lượt gọi giả lập, cấu hình AI Gateway.
- Toàn bộ regression hiện hữu vẫn phải đạt trước bàn giao SHA cuối.

## Giới hạn trước Layer 2B

Layer 2B chưa phê duyệt kích hoạt. Trước cuộc trò chuyện thật đầu tiên
cần kiểm toán Layer 2A, cấu hình Access thật, provision hạ tầng được
Minh Trí phê duyệt chi phí, xác minh quyền Muse Spark và model ID,
khóa qua trang bảo mật, ngân sách ngày và tháng, phê duyệt System
Instructions v4, kiểm chứng AI Gateway thực tế và Preview riêng tư chỉ
Minh Trí.
