# TRI Brain Owner Acceptance và gói phê duyệt Layer 2B - 28/12/2026

## Owner Acceptance của Tri

Tri gửi ba ảnh lúc 11:51 đến 11:52 ngày 28/12/2026 Asia/Kuala_Lumpur từ Private Preview `feature-tri-brain-layer01.tri-fun-rich.pages.dev`:

- Đăng nhập Cloudflare Access thành công và vào TRI Workspace.
- Gửi "Xin chào Tri", giao diện báo Hoàn thành, Quyết toán SETTLED.
- Phản hồi ghi rõ SIMULATION - Mô phỏng kiểm thử tích hợp Layer 2A, không phải TRI thật, đường thực thi thống nhất đã nhận System Instructions phía máy chủ.
- Admin Control mở được, config version 1, approval layer-2a-integration-simulation-only.
- Ngân sách 0 USD/ngày, 0 USD/tháng, budget version 1.
- Simulation Provider và Simulation model bật primary. Muse, Gemini, OpenAI chưa cấu hình và tắt. Ember, Spark, Wonder, Gemini specialist, OpenAI specialist chưa cấu hình và tắt.
- Automatic fallback khóa cứng pilot. Emergency Stop đang tắt, chưa có bằng chứng ảnh Tri bật STOP, xác nhận chat bị chặn, RESUME và chat lại.

Kết luận: Owner Acceptance PASS cho đăng nhập, Simulation Chat, settlement hiển thị và Admin Control. Emergency Stop owner test còn chờ bằng chứng riêng, không suy diễn đã đạt từ ảnh trạng thái tắt.

## Đối chiếu Audit, Checkpoint, Settlement, Durable

Kiểm tra chỉ siêu dữ liệu bằng Cloudflare connector trực tiếp, không đọc nội dung riêng tư, không đọc secret:

- Pages project tri-fun-rich, Preview provider simulation, environment preview, deployment tri-fun-rich-preview.
- Preview có bindings TRI_BRAIN_STATE và TRI_BRAIN_CHECKPOINT; production không env bộ não và không Durable Object binding.
- Hai SQLite Durable Object namespaces riêng: TriBrainStateDurableObject và TriBrainCheckpointDurableObject trên Worker tri-brain-state-preview.
- Access TRI Brain Private Preview Owner Only, session 24h, domain branch và wildcard Preview, audience hiện diện.
- AI Gateway tri-brain-private-preview: authentication ON, BYOK Only ON, cache TTL 0, collect logs OFF, logpush OFF, retry tối đa 1, rate limit 1 mỗi 60 giây.
- Deployment nghiệm thu 8a96450c success commit 0707a1aad23f8a7555abaf645abf4e762c9525cf. Deployment Preview cuối 7a9f26e2 success commit d6331f6fd5cc2f40f2513a247f9fcdc6606e44cd thuộc vòng RESUMING, Simulation terminology và cách ly URL; kết luận ảnh nghiệm thu của Tri trên 0707a1a được giữ nguyên.
- Chưa đăng nhập branch và deployment cố định 8a96450c đều GET 302 Access; POST chat Preview 302 Access. Production tri.fun.rich GET 200, POST /api/chat 405 UI ONLY.
- Ảnh SETTLED cùng đường mã bắt buộc audit và checkpoint trước provider, settlement sau usage, checkpoint store riêng là bằng chứng gián tiếp nhất quán. Không có endpoint đọc audit công khai và không dùng phiên đăng nhập hay secret của Tri, nên chưa đọc trực tiếp audit seq, lastHash, checkpoint signature hoặc reservation record. Không tuyên bố đã kiểm chứng trực tiếp các giá trị nội bộ đó.
- Billing Read vẫn chưa xác minh hóa đơn trực tiếp. Không nâng gói, mua credit, bật Unified Billing, cấp khóa mô hình, chi AI, merge hoặc production chat.

## Gói phê duyệt Layer 2B TRI First Conversation

Layer 2B chưa được phê duyệt và chưa kích hoạt. Đề xuất Tri phê duyệt riêng toàn bộ cấu hình sau:

- Người dùng duy nhất: Tri, Private Preview Owner Only, văn bản.
- Nhà cung cấp: Meta Model API. Model đề xuất Muse Spark 1.3, phải xác minh quyền tài khoản, model ID chính xác, giá, streaming, usage, điều khoản dữ liệu và tương thích Cloudflare AI Gateway trước khi bật. Nếu Gateway không tương thích, dùng Muse trực tiếp phía máy chủ qua TRI Intelligence Gateway theo phương án đã thống nhất.
- System Instructions: tri-system-instructions-v4-2026-12-28, SHA-256 e90285c09b158396917f15509b96142d5805f29cd0a115f9156d75c1e41601dc, slogan duy nhất TENACITY - RESILIENCE - INTELLIGENCE, KIÊN TRÌ - BỀN BỈ - TRÍ TUỆ.
- Ngân sách đề xuất: 0,50 USD/ngày, 10 USD/tháng. Reserve theo tối đa 8.000 input token gồm System Instructions và ngữ cảnh, 2.000 output token. Một request đồng thời.
- Fallback khóa cứng, retry tự động tắt, Wonder, Ember, Gemini, OpenAI tắt trong First Conversation. Admin toggles không tự cấp khóa, ngân sách hoặc quyền gọi thật.
- API key riêng TRI qua trang bảo mật, chỉ phía máy chủ, endpoint và model allowlist, không Unified Billing, không cache hoặc log prompt/response.
- Approval record gắn Tri, environment preview, provider, model ID, System Instructions version và SHA-256, budget caps/version/approval ID, config SHA-256, thời hạn và dùng một lần khi áp dụng thay đổi.
- Emergency Stop STOP luôn khóa, RESUMING khóa provider tới khi audit và checkpoint xong, RESUME Fail Closed. Rollback tắt provider/model thật, ngân sách về 0, giữ audit/checkpoint, production UI ONLY.
- Agent Run, MCP, công cụ, FUN Connector, gửi tin, quà, tài chính và production chat vẫn khóa.
- Điều kiện trước lần gọi thật: Angel GPT kiểm toán bản RESUMING cuối, Tri hoàn tất hoặc miễn trừ rõ Emergency Stop owner test, xác minh model/API/giá/dữ liệu, cấp khóa bảo mật, phê duyệt ngân sách và System Instructions v4.

Câu phê duyệt đề xuất: "Phê duyệt Layer 2B TRI First Conversation trên Private Preview, Meta Muse Spark 1.3 sau xác minh model ID, System Instructions v4 SHA e90285c0, ngân sách 0,50 USD/ngày và 10 USD/tháng, chỉ Tri, fallback và retry khóa."

Thuật ngữ cập nhật theo chỉ đạo Tri 11:53 ngày 28/12/2026: Simulation - Mô phỏng cho provider/model, Test - Kiểm thử cho trạng thái; định danh cũ chỉ là alias tương thích kỹ thuật và không hiển thị.
