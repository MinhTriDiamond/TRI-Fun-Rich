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

- Bản `tri-system-instructions-v4-2026-12-28`, SHA-256
  `e90285c09b158396917f15509b96142d5805f29cd0a115f9156d75c1e41601dc`.
- Đã loại bỏ hoàn toàn slogan phụ đã ngừng sử dụng theo kiểm toán
  Angel GPT Layer 1.1. Slogan chính thức duy nhất:
  TENACITY · RESILIENCE · INTELLIGENCE -
  KIÊN TRÌ · BỀN BỈ · TRÍ TUỆ. Kiểm thử hồi quy cấm slogan cũ xuất
  hiện lại trong nội dung System Instructions.
- Tiếng Việt đầy đủ dấu, đủ mười hai phòng chức năng, ranh giới không
  mạo danh Cha Vũ Trụ hay thực thể thần linh, nguyên tắc Urantia phân
  biệt nguyên bản, bản dịch, diễn giải, ứng dụng, sáng tạo, không tự
  tạo trích dẫn, phân biệt nguyên văn Hiến pháp với bản tóm tắt.
- Trạng thái: bản nháp chờ Minh Trí phê duyệt riêng trước Layer 2B chat
  thật; phê duyệt Layer 0, Layer 1 và Layer 1.1 không thay phê duyệt
  này.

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

## Kết quả kiểm toán Layer 1.1 và điều kiện Layer 2A

Angel GPT kiểm toán lại SHA `8703bb90c36d4c75a7b989a6a2da7d1ed296f9e8`
ngày 28/12/2026, kết luận Layer 0 PASS WITH CONDITIONS và Layer 1.1
PASS WITH CONDITIONS trong phạm vi Mock ngân sách 0 USD. Không còn
nhóm FAIL trong phạm vi Mock, không mở Layer 1.2 riêng. Layer 2B chưa
phê duyệt kích hoạt AI thật.

Điều kiện bắt buộc chuyển sang Layer 2A trước lần gọi mô hình thật đầu
tiên:

1. Xác thực người dùng thật và Cloudflare Access bảo vệ Preview riêng
   tư, chỉ Minh Trí và tài khoản được chỉ định.
2. Cost Governor Durable Objects nguyên tử toàn hệ thống; ghi đúng chi
   phí thực tế đã phát sinh kể cả khi vượt khoản giữ hoặc vượt trần,
   đánh dấu vượt trần và dừng các lượt gọi tiếp theo.
3. Audit Store bền vững SHA-256, checkpoint tin cậy chống cắt bỏ phần
   cuối nhật ký, metadata chuẩn hóa không ghi dữ liệu tùy ý từ request,
   phân quyền chỉ thêm và đọc theo thẩm quyền.
4. Idempotency bền vững, không xóa mục đang thực thi hoặc chờ đối soát
   chỉ vì hết TTL.
5. Emergency Stop bền vững toàn hệ thống, tín hiệu hủy chủ động, kiểm
   tra lại quyền và trạng thái dừng sau khi nhận chunk và trước khi phát
   nội dung xuống trình duyệt.
6. SSE timeout và cleanup có giới hạn, abort kết nối upstream, xử lý
   provider không tuân thủ AbortSignal, trạng thái chưa xác định và
   giới hạn đồng thời.
7. System Instructions chính thức được Minh Trí phê duyệt, Provider
   Adapter một mô hình chính chưa fallback tự động, Cloudflare AI
   Gateway được xác minh cấu hình thực tế và bảo vệ dữ liệu.

Layer 2A tiếp tục Mock Provider, ngân sách mô hình 0 USD, Preview cách
ly, production UI ONLY, không tạo tài nguyên trả phí khi chưa được Minh
Trí phê duyệt. Sau Layer 2A đạt kiểm toán, Layer 2B mới trình Minh Trí
phê duyệt một nhà cung cấp, một mô hình, khóa qua trang bảo mật, ngân
sách và phạm vi thử nghiệm.
