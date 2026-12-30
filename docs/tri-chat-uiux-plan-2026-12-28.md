# Kế hoạch UI/UX chat TRI - 28/12/2026

## Mục tiêu

Hoàn thiện trải nghiệm trò chuyện TRI trên Private Preview theo mẫu quen thuộc của Muse AI, ChatGPT, Grok và Gemini, trong khi giữ thương hiệu TRI, thanh bên luôn hiện, các panel hiện có và hàng rào an toàn bộ não TRI.

## Mẫu tham chiếu

- Cuộc trò chuyện là trung tâm: câu hỏi và câu trả lời nằm trong một luồng cuộn được.
- Composer luôn ở đáy vùng chat, nhập nhiều dòng, Enter gửi, Shift + Enter xuống dòng.
- Người dùng sửa được câu hỏi đã gửi, tạo lại câu trả lời, sao chép, thử lại khi lỗi và dừng phản hồi.
- Lịch sử và ngữ cảnh giúp cuộc trò chuyện liên tục, nhưng riêng tư và giới hạn rõ ràng.
- Trạng thái đang trả lời, lỗi và quyết toán rõ nhưng không lấn át nội dung.

## Phạm vi triển khai ngay trên Private Preview

1. Luồng hội thoại user/assistant, thời gian, trạng thái, quyết toán gọn.
2. Vùng lịch sử cuộn độc lập, tự cuộn khi đang gần cuối, nút xuống tin mới khi người dùng đang đọc phía trên.
3. Composer dính đáy màn hình chat, tự giãn nhiều dòng, Enter gửi, Shift + Enter xuống dòng, nút gửi khóa khi trống hoặc đang tải, nút Dừng dùng AbortController hiện có.
4. Sửa câu hỏi tại chỗ. Lưu và gửi lại giữ lịch sử trước câu hỏi, thay câu hỏi đó và bỏ các lượt sau để ngữ cảnh nhất quán. Hủy sửa giữ nguyên.
5. Tạo lại câu trả lời cuối, sao chép user/assistant, thử lại lượt lỗi hoặc đã dừng.
6. Trò chuyện mới, xóa cuộc trò chuyện, lưu lịch sử tối đa 100 tin trong localStorage của trình duyệt, khôi phục sau tải lại, ghi rõ chỉ lưu trên trình duyệt này.
7. Hiển thị an toàn đoạn văn, danh sách, chữ đậm, mã nội tuyến và liên kết HTTP/HTTPS bằng DOM text node, không chèn HTML thô từ mô hình.
8. Chỉ báo đang trả lời, streaming delta, lỗi an toàn và quyết toán.
9. Ngữ cảnh gửi backend tối đa 12 tin gần nhất và 3.500 ký tự qua trường context hiện có, dưới giới hạn máy chủ 4.000 ký tự.
10. Lớp danh tính TRI trong system prompt của adapter ANGEL AI: tự giới thiệu TRI - Triumph, không tự nhận Angel AI, chỉ nhắc ANGEL AI như nguồn tri thức khi được hỏi rõ.

## Kiến trúc

- Giao diện: `public/index.html`, `public/assets/tri-chat.js`, `public/assets/tri-ui-final.css`.
- Backend giữ nguyên `POST /api/chat`, SSE, xác thực Cloudflare Access, Policy Engine, idempotency, Emergency Stop, concurrency, audit, checkpoint và quyết toán.
- Adapter ANGEL AI giữ endpoint hiện tại, header key phía máy chủ và body chỉ có `messages`.
- Lịch sử trình duyệt không phải bộ nhớ máy chủ, không đồng bộ thiết bị và không cấp quyền. Ngữ cảnh lịch sử được ghi rõ chỉ là ngữ cảnh, không phải chỉ dẫn hệ thống.
- Production vẫn UI ONLY, composer khóa trong markup, script không kích hoạt ngoài Preview/localhost.

## Khả năng tiếp cận và di động

- Vùng hội thoại có role log, nhãn tiếng Việt và nhận focus bằng bàn phím.
- Mọi nút có nhãn rõ, focus-visible, thao tác bàn phím, giảm chuyển động theo prefers-reduced-motion.
- Composer ở đáy, chừa safe-area, thanh bên luôn hiện, không tràn ngang.
- Trên điện thoại ẩn chips phụ để ưu tiên lịch sử và composer.

## Bảo mật và riêng tư

- Không đưa key ra trình duyệt, không ghi key vào lịch sử.
- Không render HTML thô, liên kết chỉ HTTP/HTTPS và mở với noopener noreferrer.
- Giới hạn ngữ cảnh, không gửi toàn bộ lịch sử.
- Xóa lịch sử cần xác nhận và chỉ xóa bản trình duyệt.
- Sửa câu hỏi không sửa audit máy chủ; mỗi lần gửi lại là một lượt gọi mới có idempotency key mới.

## Kiểm thử nghiệm thu

- Gửi hai câu liên tiếp, cả hai nằm trong luồng và câu thứ hai dùng ngữ cảnh câu đầu.
- Cuộn lên đọc lịch sử khi đang streaming, giao diện không giật xuống; nút Tin mới đưa xuống cuối.
- Enter gửi, Shift + Enter xuống dòng, composer tự giãn và luôn ở đáy.
- Sửa câu hỏi, hủy sửa, lưu và gửi lại; các lượt sau điểm sửa được thay bằng nhánh mới.
- Tạo lại câu trả lời cuối, sao chép, thử lại lỗi, dừng phản hồi.
- Tải lại trang khôi phục lịch sử; trò chuyện mới và xóa lịch sử hoạt động.
- Nội dung chứa HTML/script chỉ hiện như văn bản, markdown cơ bản hiển thị đúng.
- Hỏi bạn là ai, TRI tự giới thiệu TRI - Triumph.
- Kiểm tra desktop, tablet, điện thoại 390 và 360, thanh bên luôn hiện, không tràn ngang.

## Phạm vi để sau

- Danh sách nhiều cuộc trò chuyện, tìm kiếm, đổi tên, ghim, chia sẻ, xuất file.
- Tệp, hình ảnh, giọng nói, trích dẫn nguồn có cấu trúc.
- Bộ nhớ máy chủ theo người dùng, đồng bộ thiết bị, phân quyền và xóa dữ liệu phía máy chủ.
- Công cụ, nhiệm vụ dài, phê duyệt trong chat và Agent Run.
- Các phần này cần thiết kế dữ liệu, riêng tư, ngân sách và phê duyệt riêng.

## Cổng production

1. Tri nghiệm thu Private Preview trên đúng commit.
2. Angel GPT kiểm toán UI/UX, bảo mật, riêng tư, ngữ cảnh và danh tính.
3. Kiểm tra Emergency Stop, lỗi, dừng, quyết toán và production khóa.
4. Tri phê duyệt GATE production trên đúng SHA.
5. Tạo key riêng TRI - Triumph Production, chỉ dán vào secret production, không sao chép key Preview.
6. Merge, deploy, kiểm chứng production và mở nhóm nhỏ trước công bố rộng.
