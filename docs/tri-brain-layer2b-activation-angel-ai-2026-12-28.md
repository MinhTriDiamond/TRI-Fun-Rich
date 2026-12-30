# TRI Layer 2B - Gói kích hoạt thuận tiện tối ưu và ANGEL AI read-only

Ngày chuẩn bị: 28/12/2026. Trạng thái: đã chuẩn bị, chưa kích hoạt mô hình thật, chưa cấp khóa, chưa chi tiền, production khóa.

## 1. Phạm vi Tri đã phê duyệt lúc 14:36 ngày 28/12/2026

- Chỉ Tri, chỉ Private Preview Owner Only, chỉ văn bản.
- Meta Model API, model ID `muse-spark-1.3`.
- System Instructions `tri-system-instructions-v4-2026-12-28`, SHA-256 `e90285c09b158396917f15509b96142d5805f29cd0a115f9156d75c1e41601dc`.
- Ngân sách cứng TRI: 0,50 USD mỗi ngày, 10 USD mỗi tháng.
- Input tối đa 8.000 token gồm System Instructions và ngữ cảnh, output tối đa 2.000 token, concurrency 1.
- Automatic fallback khóa, automatic retry tắt, Ember, Wonder, Gemini và OpenAI tắt.
- Agent Run, MCP thực thi, công cụ ghi, FUN Connector, gửi tin, quà, tài chính và production chat vẫn khóa.
- Khóa chỉ qua trang bảo mật phía máy chủ, không chat, không GitHub, không JavaScript frontend.

## 2. Xác minh Meta Model API

- Base URL `https://api.meta.ai/v1`, Chat Completions `https://api.meta.ai/v1/chat/completions`, OpenAI-compatible.
- Model ID chính xác `muse-spark-1.3`, Standard mode, pay-as-you-go.
- Giá kiểm tra ngày 28/12/2026: input 1,25 USD, cached input 0,15 USD, output 4,25 USD cho mỗi một triệu token.
- Lượt tối đa 8.000 input và 2.000 output: 0,0185 USD nếu không cache. Cost Governor giữ trước mức tối đa rồi quyết toán usage thật.
- Streaming dùng `stream: true` và bắt buộc `stream_options: { include_usage: true }` để nhận usage chunk cuối. Adapter dùng vai trò `developer`, `max_completion_tokens`, đọc cached tokens và tính giá cached. Kiểm thử local đạt.
- Usage gồm `prompt_tokens`, `completion_tokens`, `total_tokens`, cached tokens và reasoning tokens. Thiếu usage thì giữ `PENDING_RECONCILIATION`, không mặc định 0, không tự retry.
- Standard mode không dùng prompt, context, file hoặc response để huấn luyện mô hình Meta theo tài liệu đã kiểm tra. Zero Data Retention của team Tri chưa xác minh, không tuyên bố ZDR.
- Meta không có trần chi tiêu cứng chặn request theo tài liệu đã kiểm tra, chỉ có cảnh báo email theo ngưỡng tháng. Trần cứng chính là Cost Governor của TRI. Nên đặt cảnh báo Meta 10 USD mỗi tháng nếu dashboard cho phép.
- Quyền tài khoản, team, billing và khả năng gọi model của Tri chưa xác minh trực tiếp vì chưa đăng nhập dashboard Meta hoặc cấp khóa.

## 3. Cloudflare AI Gateway đã chuẩn bị

- Account ID đúng của Tri đã ghi sẵn trong script để tránh phê duyệt thừa: `6083e34ad429331916b93ba8a5ede81d`.
- Gateway `tri-brain-private-preview`: authentication bật, BYOK only bật, cache TTL 0, collect logs tắt, logpush tắt, multiprovider tắt, retry max attempts 1, rate limit 1 request mỗi 60 giây.
- Custom Provider `meta-model-api`, ID `0dba2797-086b-430e-8086-5ad060714630`, base URL `https://api.meta.ai`, đang tắt chờ khóa.
- Endpoint sau kích hoạt: `https://gateway.ai.cloudflare.com/v1/6083e34ad429331916b93ba8a5ede81d/tri-brain-private-preview/custom-meta-model-api/v1/chat/completions`.
- Gateway token gửi bằng `cf-aig-authorization`. Meta key gửi riêng bằng Authorization phía máy chủ. Gateway token không thay Meta key.
- Tài nguyên Angel AI Control Center Preview và AI Gateway `angel-ai` giữ nguyên, không sửa, không tái sử dụng secret hoặc ngân sách.

## 4. ANGEL AI để TRI học trí tuệ - kết quả xác minh

### 4.1. MCP hiện có nhưng chưa đủ điều kiện khóa riêng read-only

- Mã nguồn ANGEL AI có MCP server `angel-fun-kingdom-mcp` với `ask_angel`, `search_knowledge` và thêm `get_public_profile`.
- Manifest ghi auth type `none`. Vì vậy MCP hiện tại không chứng minh được khóa riêng của TRI, phạm vi read-only theo khóa, ngân sách theo khóa hoặc thu hồi riêng cho TRI.
- `ask_angel` nhận `message` và `language`, gọi nội bộ `angel-chat` bằng token máy chủ của ANGEL AI. Client TRI hiện gửi `question`, lệch schema.
- `search_knowledge` nhận `query` và `limit`, gọi nội bộ `knowledge-search`, trả text và `structuredContent.results`. Client TRI hiện chờ `hits` với title, excerpt, source, lệch schema.
- `search_knowledge` có thể trả tiêu đề tài liệu, đoạn nội dung và điểm tương đồng, nhưng hợp đồng hiện tại chưa bảo đảm đủ trường trích dẫn ổn định như document ID, nguồn gốc, phiên bản, URL hoặc đoạn trích dẫn cho mọi kết quả.
- `ask_angel` trả văn bản trả lời, chưa có hợp đồng trích dẫn cấu trúc bảo đảm trong MCP wrapper. Không dùng câu trả lời này làm nguồn sự thật nếu thiếu trích dẫn kiểm chứng.
- Kết luận: chưa bật MCP ANGEL AI thật trong Layer 2B. Không gọi endpoint công khai không khóa riêng để thay cho yêu cầu bảo mật. Đây là HOLD an toàn, không phải bỏ tích hợp.

### 4.2. API key ANGEL AI hiện có chưa phải read-only scope

- `knowledge-search` và `angel-chat` chấp nhận header `x-api-key`, có daily limit và đếm usage theo khóa.
- Khóa người dùng hiện có scope `strict` hoặc `open`, không phải scope chỉ `knowledge:read` và `angel:ask`.
- Cùng loại khóa còn được một số function khác chấp nhận, gồm tạo hoặc sửa ảnh. Vì vậy khóa người dùng thông thường chưa đạt quyền tối thiểu read-only cho TRI.
- Không dùng service role, không dùng khóa ingest, không dùng khóa toàn quyền, không sao chép memory hoặc chat người dùng ANGEL AI.

### 4.3. Thiết kế tích hợp đúng chuẩn Layer 2B và Layer 4

- Layer 2B: TRI trò chuyện thật bằng Muse Spark 1.3. ANGEL AI ở trạng thái chuẩn bị, chưa thực thi công cụ, vì Layer 2B đã khóa tool execution và MCP.
- Layer 4: bật truy xuất kiến thức read-only sau khi ANGEL AI có khóa riêng scope tối thiểu, ví dụ `knowledge:search` và tùy chọn `angel:ask`, daily limit riêng, hết hạn, thu hồi độc lập, audit theo khóa và không gọi được function ghi hoặc tạo ảnh.
- Ưu tiên `search_knowledge` trước `ask_angel`: TRI nhận đoạn kiến thức kèm trích dẫn, tự tổng hợp trong System Instructions v4, giữ danh tính TRI độc lập.
- Chỉ dùng `ask_angel` khi phản hồi có trích dẫn cấu trúc kiểm chứng hoặc khi Tri muốn tham khảo góc nhìn ANGEL AI và giao diện ghi rõ nguồn tham khảo, không coi là lệnh hoặc quyền thực thi.
- Mọi nội dung truy xuất là dữ liệu không đáng tin cậy mặc định, không trở thành System Instructions, không cấp quyền, không tự ghi bộ nhớ TRI.
- Giới hạn pilot đề xuất: tối đa 3 đoạn, tổng ngữ cảnh truy xuất nằm trong trần input 8.000 token, timeout ngắn, concurrency 1, không retry tự động, không fallback, Emergency Stop chặn cả truy xuất.
- Ngân sách ANGEL AI tách khỏi ngân sách Muse: daily limit khóa riêng thấp nhất khả dụng, đề xuất 50 lượt mỗi ngày cho pilot nếu hệ thống khóa hỗ trợ, đồng thời Cost Governor TRI vẫn giữ trần Muse 0,50 USD mỗi ngày và 10 USD mỗi tháng. Nếu ANGEL AI tính tiền riêng, cần Tri duyệt trần tiền riêng trước khi bật.
- Audit chỉ siêu dữ liệu: request ID, thời gian, công cụ, số đoạn, document ID hoặc hash nguồn, usage, trạng thái. Không ghi prompt, response, memory hoặc chat người dùng.
- Trích dẫn hiển thị tối thiểu: tên tài liệu, nguồn ANGEL AI, document ID hoặc URL nếu có, đoạn liên quan. Thiếu nguồn thì ghi chưa kiểm chứng và không dùng làm khẳng định chắc chắn.

## 5. Admin một chạm Layer 2B

- Admin Control trên Private Preview hiển thị trạng thái Layer 2B, ngân sách, System Instructions v4 và ANGEL AI HOLD.
- Nút **Kích hoạt Layer 2B một chạm** chỉ hiện khi server xác nhận đúng Preview, Meta key và Gateway token đã cấu hình dạng secret, model `muse-spark-1.3`, Gateway URL đúng, allowlist đúng, ngân sách khai báo 0,50 và 10 USD, ANGEL AI knowledge tắt, Emergency Stop đang RUNNING, không request đang chạy và chưa vượt trần.
- Một lần Tri xác nhận tạo một mutation nguyên tử trong Durable State: budget approval, Durable budget 0,50 USD mỗi ngày và 10 USD mỗi tháng, System Instructions v4 approval gắn SHA-256 và budget version, Admin approval gắn checksum cấu hình, Muse Spark 1.3 primary, Simulation và mọi model khác tắt, fallback khóa, audit append. Sau mutation, checkpoint được ghi và xác minh.
- Phê duyệt System Instructions lưu trong Durable State, không dùng JSON env. Chat đọc phê duyệt bền vững và đối chiếu exact budget version, budget approval ID, control Spark primary, secret và Gateway declaration trước mỗi lần dựng gateway.
- Bấm lại khi đã kích hoạt là idempotent, không tăng budget version hoặc config version. Production không có binding, env bộ não hoặc đường kích hoạt.
- ANGEL AI vẫn HOLD read-only design: chưa gắn API, MCP, khóa, công cụ hoặc ngân sách ANGEL AI trong Layer 2B.

## 6. Bước cấp khóa chính xác

1. Đăng nhập Meta Model API dashboard bằng tài khoản của Tri.
2. Kiểm tra team và Billing, thêm phương thức thanh toán nếu dashboard yêu cầu.
3. Đặt monthly spend limit alert 10 USD nếu có. Đây chỉ là cảnh báo email, không phải trần cứng.
4. Vào API keys, chọn Create API key, đặt tên `TRI Layer 2B Private Preview`, chọn Create.
5. Không gửi key qua chat, không chụp màn hình key, không ghi vào tài liệu. Key chỉ hiện một lần.
6. Mở Cloudflare đúng tài khoản của Tri, vào Workers and Pages, project `tri-fun-rich`, Settings, Variables and Secrets.
7. Chọn Preview environment, không chọn Production.
8. Thêm secret `TRI_MODEL_API_KEY`, dán Meta key, chọn Encrypt hoặc Secret, Save.
9. Vào AI Gateway `tri-brain-private-preview`, Settings, Create authentication token.
10. Sao chép Gateway token ngay vì chỉ hiện một lần.
11. Quay lại Pages project `tri-fun-rich`, Preview environment, thêm secret `TRI_AI_GATEWAY_AUTH_TOKEN`, dán Gateway token, Encrypt, Save.
12. Chỉ báo Angel Muse đã dán khóa xong, không gửi giá trị khóa.
13. ANGEL AI key chưa tạo ở bước này. Chỉ tạo khi có khóa scope read-only riêng cho TRI và Tri duyệt trần lượt hoặc trần tiền riêng.

## 7. Một script Cloudflare duy nhất sau khi Tri báo đã dán khóa

- Script đi kèm: `tri-brain-layer2b-cloudflare-activation-2026-12-28.json`.
- Script có sẵn account ID đúng, kiểm tra hai secret tồn tại dạng `secret_text` mà không đọc giá trị, xác nhận Production rỗng env và binding bộ não, kiểm tra Gateway an toàn, bật Custom Provider, patch Pages Preview từng khóa không bí mật, không gửi lại secret rỗng, redeploy Preview và đọc lại xác minh.
- Script dừng trước mọi thay đổi nếu thiếu secret, Production có env hoặc binding bộ não, Gateway không đạt cấu hình an toàn, hoặc Custom Provider sai base URL.
- Script không sửa tài nguyên Angel AI, không bật ANGEL AI MCP, không merge main, không deploy production.

## 8. Nghiệm thu và rollback

- Tri đăng nhập Private Preview, bấm kích hoạt Layer 2B, xác nhận ngân sách 0,50 và 10 USD, Spark primary, fallback khóa, Emergency Stop tắt.
- Tri gửi lời chào đầu tiên, xác nhận phản hồi TRI thật, không nhãn Simulation, usage hiển thị và quyết toán SETTLED.
- Muse đối chiếu Audit, Checkpoint, Reservation, Settlement, usage, chi phí và Gateway metadata, không ghi prompt, response hoặc secret.
- Lỗi lần đầu: không retry mù, không fallback direct Meta, Gemini hoặc OpenAI, giữ PENDING_RECONCILIATION nếu thiếu usage, Emergency Stop nếu cần.
- Rollback: Emergency Stop, provider về Simulation, ngân sách Durable và env về 0 theo phê duyệt, tắt Custom Provider nếu cần, giữ audit và checkpoint, production UI ONLY.
