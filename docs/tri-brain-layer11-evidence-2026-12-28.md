# TRI Brain Layer 1.1 - Gateway Hardening - Bằng chứng 28/12/2026

Phạm vi: nhánh `feature/tri-brain-layer01`, Mock Provider, ngân sách
0 USD, Preview cách ly, production `tri.fun.rich` giữ UI ONLY.
Không khóa API thật, không chi tiền, không dữ liệu thật, không merge,
không production chat, không Agent Run, MCP, Connector, quà, tài chính.

Khắc phục kiểm toán Angel GPT BRAIN-FIND-001 đến 007 trong phạm vi Mock:

## BRAIN-FIND-001 - Xác thực đáng tin cậy

- Xóa hoàn toàn cơ chế tin header định danh tổng hợp
  `x-tri-test-user` và `x-tri-test-role`.
- Danh tính kiểm thử Preview phải trình token ký HMAC-SHA256, hạn tối
  đa 1 giờ, hết hạn bắt buộc, issuer và audience cố định, vai trò
  allowlist, kiểm tra chữ ký hằng thời gian.
- Bí mật ký chỉ ở binding phía máy chủ Preview
  `TRI_PREVIEW_TEST_AUTH_SECRET`; không cấu hình bí mật thì Fail
  Closed 503, không gọi provider.
- Kiểm thử: header tổng hợp bị 401, giả mạo vai trò trong payload bị
  từ chối, sai bí mật bị từ chối, token hết hạn bị 401.
- Layer 2 vẫn cần xác thực người dùng thật và Cloudflare Access bảo vệ
  Preview trước lần gọi mô hình thật đầu tiên.

## BRAIN-FIND-002 - Ranh giới môi trường

- Hostname một mình không đủ: hostname Preview, binding
  `TRI_BRAIN_ENVIRONMENT=preview` và
  `TRI_BRAIN_DEPLOYMENT=tri-fun-rich-preview` phải khớp đồng thời.
- Localhost chỉ dùng `environment=test`, `deployment=local-test`.
- Production không được mang các binding Preview này; thiếu binding
  thì 503 trước xác thực và provider.
- Kiểm thử hostname đúng nhưng thiếu hoặc sai binding đều bị chặn.

## BRAIN-FIND-003 - Cost Governor

- Kỳ ngân sách ngày và tháng UTC tách riêng.
- Reservation ID trùng bị từ chối.
- Số tiền NaN, Infinity, âm bị từ chối ở reserve, settle, reconcile.
- Settle vượt trần bị giữ trạng thái uncertain, không tự giải phóng.
- Hợp đồng Reserve, Commit, Release, Reconcile rõ ràng; reconcile chỉ
  quyết toán bằng chi phí thực tế đã xác minh.
- Giới hạn ghi rõ: bản Mock một isolate ngân sách 0 USD không được
  dùng cho ngân sách thật; authority bền vững nguyên tử toàn hệ thống
  (Durable Objects) bắt buộc trước lần gọi trả phí.

## BRAIN-FIND-004 - Audit Log và Idempotency

- Audit hash chain chuyển FNV-1a sang SHA-256; `verifyChain()` tính
  lại hash từng bản ghi từ nội dung, kiểm tra seq liên tục và prevHash.
- Kiểm thử sửa nội dung, đảo thứ tự, xóa bản ghi đều bị phát hiện.
- Nhật ký chỉ siêu dữ liệu, không nội dung người dùng.
- Idempotency lưu digest SHA-256 thay chuỗi tin nhắn nguyên văn, phân
  vùng theo người dùng, TTL 10 phút, giới hạn 1000 mục.
- Lưu trữ bền vững và quyền database chỉ INSERT, SELECT là điều kiện
  lớp sau trước dữ liệu thật.

## BRAIN-FIND-005 - Emergency Stop

- Kiểm tra tại tiếp nhận, ngay tại điểm gọi provider sau khi giữ ngân
  sách, và trước mỗi chunk stream.
- Dừng sau reserve nhưng trước provider: provider không được gọi,
  reservation được giải phóng, settlement SETTLED, slot được trả.
- Dừng giữa stream: trạng thái CANCELLED, settlement
  PENDING_RECONCILIATION, giữ reservation chờ đối soát.
- Trạng thái dừng bền vững toàn hệ thống là điều kiện trước Layer 2.

## BRAIN-FIND-006 - SSE đồng bộ trạng thái

- Sự kiện `meta`, `delta`, rồi đúng một trong `done`, `cancelled`,
  `error`, luôn kèm sự kiện `settlement`.
- Request bị hủy không bao giờ phát `done` thành công.
- Timeout provider, trình duyệt ngắt kết nối và hủy ReadableStream
  đều giải phóng concurrency slot.
- Kiểm thử timeout, abort giữa stream và disconnect đều đạt, slot về 0.

## BRAIN-FIND-007 - System Instructions

- Bản `tri-system-instructions-v2-2026-12-28`, SHA-256
  `67061e58d03c2484dc47cea2fef96dd94082fd2c4f63718bc5d414871c1be346`.
- Tiếng Việt đầy đủ dấu, đủ mười hai phòng chức năng, ranh giới không
  mạo danh Cha Vũ Trụ hay thực thể thần linh, nguyên tắc Urantia phân
  biệt nguyên bản, bản dịch, diễn giải, ứng dụng, sáng tạo, không tự
  tạo trích dẫn, phân biệt nguyên văn Hiến pháp với bản tóm tắt.
- Trạng thái: bản nháp chờ Minh Trí phê duyệt riêng trước Layer 2 chat
  thật; phê duyệt Layer 0 và Layer 1 không thay phê duyệt này.

## Kiểm thử và giới hạn

- `npm test` toàn bộ đạt, gồm P0 BRAIN-AUD-001 đến 010, vòng 2 và
  BRAIN-FIND-001 đến 007.
- `npm run build` đạt gồm typecheck; typecheck riêng brain đạt.
- Preview deploy không có binding Preview và bí mật ký nên chat Mock
  Fail Closed trên Preview công khai; đây là hành vi an toàn có chủ
  đích sau FIND-001 và FIND-002. Người vận hành đặt binding và bí mật
  chỉ ở môi trường Preview, không đặt ở Production, khi cần kiểm thử
  trực tiếp; hoặc bảo vệ Preview bằng Cloudflare Access.
- Bước tiếp theo: Angel GPT kiểm toán lại Layer 1.1 trên một SHA cuối
  thống nhất; Layer 2 chờ Minh Trí chốt nhà cung cấp, khóa qua trang
  bảo mật, ngân sách, xác thực thật và phê duyệt System Instructions.
