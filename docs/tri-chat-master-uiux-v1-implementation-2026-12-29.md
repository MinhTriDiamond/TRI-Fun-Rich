# TRI Chat Master UI/UX Specification V1.0 - Implementation Evidence

Ngày: 29/12/2026
Phạm vi: Private Preview, Phase A+B+C. Production HOLD, UI ONLY, chưa merge.
Quota pilot giữ nguyên: 50 lượt upstream/ngày, 1.000 lượt/tháng, concurrency 1.
Chỉ `angel-chat` trong phạm vi đã duyệt. Knowledge-search, image, edit-image, voice, file và tools vẫn khóa.

## Gap audit từ 04448b2

Đã có trước vòng này: nhiều cuộc trò chuyện tuyến tính, tìm theo tiêu đề, đổi tên, xóa, Không lưu lịch sử, TTL, phân vùng danh tính, composer dính đáy, sửa/tạo lại/thử lại nhưng cắt lịch sử, Markdown cơ bản, SSE và quota Durable.

Khoảng trống đã xử lý:

- Bố cục còn nền cảnh lớn, sidebar 248px và nội dung phụ chiếm ưu thế.
- Chưa nhóm Hôm nay/Hôm qua/7 ngày/30 ngày/Cũ hơn, chưa tìm nội dung, ghim, lưu trữ/khôi phục.
- Chưa có Conversation Tree, phiên bản sửa/tạo lại, điều hướng nhánh, bản nháp từng cuộc trò chuyện.
- Composer một hàng, chưa bảo vệ IME đầy đủ, chưa có footer.
- Assistant còn bubble/card, chưa feedback cục bộ, copy chưa đổi dấu kiểm.
- Markdown thiếu checklist, đường kẻ, tên ngôn ngữ code.
- Sidebar điện thoại chưa drawer đúng chuẩn, tài khoản chưa rõ.
- Cuộn chưa giữ anchor khi render lại.

## Đã triển khai

### Phase A - UI foundation

- Nền trắng sạch, sidebar 272px, thu gọn 52px desktop, drawer điện thoại có backdrop.
- Header 56px, TRI - Triumph, chế độ Tự động, menu ba chấm.
- Chat trống: lời chào và composer gần trung tâm; gửi tin đầu tiên thì lời chào biến mất, composer xuống đáy.
- Conversation và composer tối đa 800px. User bubble xám sáng căn phải; assistant văn bản trực tiếp, không bubble/card.
- Một hình TRI nhỏ sát mép phải desktop rộng, ẩn dưới 1100px.
- Composer hai hàng, dấu cộng chỉ chứa công cụ chưa kết nối và bị khóa trung thực, auto-grow tối đa 200px, Enter gửi, Shift+Enter xuống dòng, IME composition guard.
- Footer: TRI có thể mắc lỗi. Hãy kiểm tra thông tin quan trọng.
- Scroll engine: tự cuộn khi cách đáy dưới 80px, nút xuống cuối, giữ anchor, thanh cuộn mờ.
- Tooltip hiện ngay, focus-visible, touch actions, reduced motion, safe-area, 100dvh.

### Phase B - Conversation experience

- Schema v4: Conversation có ownerPartition, activeLeafId, pinned, archived, draft, schemaVersion.
- Message có parentMessageId, conversationId, status, requestId, settlementStatus, usageKind, responseSource, feedback.
- Migration v2/v3 sang v4, giữ mọi nút hợp lệ bất kể tuổi, không trộn phân vùng. Chính sách Tri duyệt 29/12/2026: giữ tới khi người dùng xóa, không hết hạn 7 ngày.
- Sửa câu hỏi tạo user sibling và nhánh mới; phiên bản cũ còn nguyên.
- Tạo lại/thử lại tạo assistant sibling; câu trả lời cũ còn nguyên.
- Điều hướng ‹ n/m › chuyển nhánh cục bộ, không gọi AI, không tiêu quota.
- Context chỉ lấy tổ tiên của nhánh hiện tại, cặp hỏi đáp hoàn chỉnh, giới hạn 12 tin và 3.500 ký tự.
- Nhiều cuộc trò chuyện, nhóm thời gian, ghim, lưu trữ/khôi phục, đổi tên, xóa có xác nhận.
- Tìm tiêu đề và nội dung cục bộ, đoạn trích, Cmd/Ctrl+K.
- Bản nháp riêng từng cuộc trò chuyện; Lưu trữ chỉ ẩn và khôi phục được; Không lưu lịch sử là chế độ tạm thời, giữ trong bộ nhớ phiên và xóa bản lưu thiết bị. Có xuất JSON, xóa toàn bộ có xác nhận và cảnh báo dung lượng localStorage, không tự xóa lịch sử cũ.
- Request gắn conversationId/messageId; chặn chuyển/xóa/tạo chat khi đang gọi, concurrency 1.
- Feedback tốt/chưa tốt chỉ lưu cục bộ trên thiết bị.
- Markdown an toàn: heading, danh sách, checklist, quote, bảng, code có ngôn ngữ và copy, đường kẻ, liên kết HTTP/HTTPS không credential, không HTML thô.

### Phase C - Reliability

- Giữ Session Bootstrap trước lịch sử, history partition binding phía server, quota một ledger, Emergency Stop, SSE terminal/settlement.
- Stop chuyển từ nút gửi, retry là lượt mới, lỗi hiện một lần tại assistant, không raw code.
- Reload biến streaming thành interrupted, không tự gửi lại.
- Không giả streaming, suy nghĩ, công cụ, quota hoặc tính năng.
- Worker contract không đổi trong vòng UI/data-model cục bộ này, nên không deploy lại Worker và không chạm state/quota/audit/checkpoint.

## Test matrix evidence

Tự động đạt:

- `npm test --prefix tests`: toàn bộ suite đạt, gồm security, council, connector, agent, brain, private preview và tri-chat-uiux.
- `npm run build`: đạt typecheck và bundle.
- Behavior mới: migration v4, active path, edit branch, regenerate sibling, branch switch, context path-only, grouping, search snippet.
- Hồi quy cũ: partition mismatch, quota, Emergency Stop race, SSE, identity, Admin migration, production lock.

Ảnh chụp cục bộ Chromium headless, trạng thái chưa xác thực vì không dùng phiên Cloudflare Access thật:

- `docs/evidence/tri-chat-master-v1/desktop.png` 1440x900.
- `docs/evidence/tri-chat-master-v1/tablet.png` 768x1024.
- `docs/evidence/tri-chat-master-v1/mobile.png` 390x844.

Chưa thay thế nghiệm thu thật của Tri trên desktop, iPhone, Android, bàn phím ảo và screen reader. Video thao tác chưa tạo; cần nghiệm thu trình duyệt thật sau deployment Preview.

## Rollback

- Revert commit vòng Master UI/UX trên nhánh Preview hoặc redeploy Pages commit 04448b2.
- Dữ liệu v4 nằm cục bộ theo phân vùng; bản cũ đọc v3/v2 còn tồn tại nếu chưa bị ghi đè, nhưng lịch sử tạo mới ở v4 sẽ không hiện ở bản cũ. Không xóa v4 khi rollback để tránh mất dữ liệu.
- Worker, quota, audit, checkpoint và production không đổi.

## Gate

- GATE 1: chờ Tri nghiệm thu đúng SHA cuối trên Private Preview.
- GATE 2: chờ Angel GPT kiểm toán lại đúng SHA cuối.
- GATE 3 production: chưa cấp. Production vẫn HOLD/UI ONLY.
