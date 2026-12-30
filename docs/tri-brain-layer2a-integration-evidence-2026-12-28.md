# TRI Brain Layer 2A Integration - Bằng chứng 28/12/2026

Tri đồng ý phương án lai linh hoạt lúc 11:04 ngày 28/12/2026, yêu cầu giao diện chuyển đổi linh hoạt nút gạt on/off thuận tiện admin. Vòng này dùng simulation provider, ngân sách mô hình 0 USD, Preview cách ly, production tri.fun.rich giữ UI ONLY. Không khóa API thật, không chi tiền, không tài nguyên trả phí, không dữ liệu thật, không merge production, Agent Run, MCP, Connector, gửi tin, quà hay tài chính vẫn khóa.

## Đường thực thi thống nhất

Một đường duy nhất `POST /api/chat`:

1. Real Auth: Cloudflare Access JWT RS256, JWKS tải từ team domain HTTPS, cache 5 phút, refetch một lần khi xoay khóa, issuer, audience, hạn, subject, email và allowlist.
2. Policy Engine Default Deny độc lập LLM, hành động khóa và mẫu chèn lệnh bị chặn.
3. Durable Idempotency: digest SHA-256 phân vùng người dùng, replay, conflict 409, executing và pending-reconciliation không bị TTL xóa.
4. Model Router theo Admin Control: chính, dự phòng, chuyên biệt, tắt. Một mô hình mỗi lượt, Wonder khóa khi chưa phê duyệt.
5. Durable Cost Governor: giữ trước nguyên tử qua một Durable Object authority, kỳ ngày và tháng UTC, reservation trùng và số không hợp lệ bị từ chối, chi phí thực tế vượt trần vẫn ghi đúng rồi dừng lượt tiếp theo, ngân sách thay đổi bằng phiên bản và phê duyệt.
6. Emergency Stop bền vững: kiểm tra trước provider, trước chunk, sau chunk trước khi phát; admin operator dừng và mở lại có audit.
7. Provider Adapter: System Instructions v4 nạp phía máy chủ, phiên bản và SHA-256 đối chiếu, người dùng không sửa được qua request.
8. SSE: meta, delta, đúng một done, cancelled hoặc error, luôn settlement.
9. Usage Settlement: input, output, billable token, provider request ID, finish reason, settlement. Thiếu hoặc sai usage thì PENDING_RECONCILIATION, không mặc định 0.
10. Durable Audit: SHA-256 hash chain, metadata allowlist, checkpoint ký HMAC lưu kho riêng ngoài dữ liệu audit, phát hiện cắt cuối chuỗi.

Test end-to-end qua chính handler `POST /api/chat` bằng simulation provider xác nhận đúng thứ tự auth, policy, idempotency, router, reserve, emergency-recheck, provider, settlement, audit.

## Provider Adapter và giới hạn token

- Muse Spark Adapter gửi System Instructions ở vai trò system, ngữ cảnh được phép và tin nhắn người dùng tách riêng.
- Giới hạn input gồm System Instructions, ngữ cảnh và tin nhắn; ước lượng bảo thủ tiếng Việt theo byte UTF-8, code point và từ; output tối đa 2.000 token, input tối đa 8.000 token.
- Giá trị giới hạn âm, 0, không nguyên hoặc vượt pilot bị từ chối.
- Endpoint, provider và model theo allowlist chính xác; redirect bị chặn bằng `redirect: manual`; URL do người dùng gửi bị bỏ qua.
- Cloudflare AI Gateway Authentication token riêng khi dùng gateway, header không log payload, không cache, tối đa một attempt.

## Admin Control Panel lai linh hoạt

- Panel riêng tư chỉ hiện trên Preview, song ngữ, responsive, trong Khu vực riêng tư.
- Nút gạt từng provider Muse, Gemini, OpenAI và simulation; từng model Ember, Spark, Wonder, Gemini specialist, OpenAI specialist, simulation và model tương lai thêm vào registry.
- Vai trò chính, dự phòng, chuyên biệt, tắt; dự phòng tự động mặc định tắt, chỉ chạy khi admin bật, lỗi trước delta đầu tiên, tối đa một lần, không fallback khi auth, policy hay ngân sách từ chối.
- Emergency Stop, ngân sách ngày và tháng, phiên bản cấu hình và ngân sách hiển thị rõ.
- Trạng thái khóa, chưa cấu hình, chưa phê duyệt hiển thị và nút bị vô hiệu hóa.
- Mặc định an toàn: chỉ simulation bật, mọi provider và model thật tắt.
- Nút gạt không tự cấp khóa, ngân sách hay quyền gọi thật. Bật thật cần đồng thời cấu hình phía máy chủ, phê duyệt nhà cung cấp, ngân sách, System Instructions, xác thực admin, phiên bản tăng dần, approval ID, audit và rollback.
- Rollback tạo phiên bản mới từ cấu hình trước, không sửa lịch sử.

## Frontend Preview

- Chat chỉ bật trên hostname Preview riêng tư; production giữ disabled trong markup và script không chạy.
- Trạng thái thật theo SSE: chưa xác thực, đã xác thực, TRI đang xử lý, TRI đang phản hồi, hoàn thành, đã dừng, thất bại, quyết toán.
- Không còn `mock: true` hay `actualUsd: 0` cố định trong đường tích hợp.
- Guard chỉ mở đúng `POST /api/chat`, `GET/POST /api/brain/admin-control`, `POST /api/brain/emergency-stop` trên Preview; mọi `/api/` khác và production vẫn khóa.

## Kiểm chứng

- `npm run build` đạt, gồm typecheck.
- `npm test` toàn bộ đạt, gồm BRAIN-AUD-001 đến 010, BRAIN-FIND-001 đến 007, Layer 2A và `brain-integration.mts` mới.
- Typecheck riêng brain, integration, chat và admin endpoint đạt.

## Giới hạn còn lại trước Layer 2B

- Chưa provision Cloudflare Access application, Durable Object namespace, checkpoint store, AI Gateway, Custom Provider, secret hay tài nguyên trả phí. Endpoint mặc định fail closed 503 khi thiếu binding.
- Chưa xác minh quyền tài khoản, model ID thật, endpoint thật, giá hiện hành và điều khoản dữ liệu tại thời điểm cấp khóa.
- System Instructions v4 vẫn chờ Tri phê duyệt riêng cho chat thật.
- Layer 2B cần kiểm toán Integration đạt, rồi Tri phê duyệt riêng một nhà cung cấp, một mô hình, khóa qua trang bảo mật, ngân sách và phạm vi thử nghiệm.


Cập nhật thuật ngữ 11:53 ngày 28/12/2026 theo chỉ đạo Tri: provider và model kiểm thử hiển thị Simulation - Mô phỏng, trạng thái kiểm thử hiển thị Test - Kiểm thử. Định danh kỹ thuật chính là simulation; định danh cũ chỉ còn là alias tương thích ở tầng cấu hình lưu trữ, biến môi trường, audit và import, được chuẩn hóa thành simulation và không hiển thị trên UI, chat response hay hồ sơ hiện hành.
