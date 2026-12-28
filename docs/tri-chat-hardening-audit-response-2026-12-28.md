# TRI Chat UI/UX & Security Hardening - phản hồi kiểm toán Angel GPT

Ngày 28/12/2026. Phạm vi Private Preview, production vẫn UI ONLY và khóa.

## Đã khắc phục
- Render tăng dần bubble assistant đang chờ/trả lời, debounce lưu lịch sử, giữ DOM tin cũ, selection, focus và scroll.
- Cảnh báo sửa câu hỏi làm mất lượt sau; cảnh báo Trò chuyện mới; sửa/gửi lại/tạo lại/thử lại là lượt gọi ANGEL AI mới có thể tiêu hao hạn mức.
- Lịch sử phân vùng bằng hash subject đã xác thực từ máy chủ, TTL 7 ngày, chế độ Không lưu lịch sử, streaming dở khôi phục thành interrupted, đồng bộ storage event giữa tab, xóa chỉ trên thiết bị.
- Context chỉ lượt completed nguyên vẹn, tối đa 12 tin, không cắt giữa tin, gắn nhãn không đáng tin cậy.
- Markdown an toàn: heading, italic, blockquote, code block sao chép code, bảng, link hiện domain, DOM text node.
- Identity deterministic cho câu hỏi danh tính, CEO, slogan VI/EN và prompt injection danh tính; output validation sửa tự nhận sai mà không thay tên nhà cung cấp máy móc.
- ANGEL AI contract hiện dùng body chỉ messages, chưa xác minh upstream streaming an toàn; giao diện nói đang chờ phản hồi đầy đủ, không giả streaming.
- Terminal state nghiêm ngặt: chỉ done hoàn thành, EOF interrupted, settlement tách riêng, Content-Type SSE kiểm tra, cancel là đã yêu cầu dừng.
- Usage minh bạch: token ước tính, quota ANGEL AI chưa đối soát, providerRequestId là tri-internal, quyết toán TRI USD tách riêng.
- Accessibility: touch target 44px, focus-visible, reduced motion trong CSS và JS.

## Còn P0 trước production
- Nghiệm thu trình duyệt thật desktop, tablet, iPhone, Android, bàn phím ảo và screen reader.
- Đối soát quota/usage ANGEL AI thật hoặc trần lượt TRI riêng được phê duyệt và thực thi bền vững.
- Cấu hình production riêng: auth, secret TRI - Triumph Production, Durable State, checkpoint, quota, feature flag, rollback.
- Angel GPT kiểm toán lại đúng SHA cuối, Tri phê duyệt GATE production đúng SHA, pilot nhóm nhỏ trước công bố rộng.
