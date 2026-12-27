# Văn phòng TRI chính thức - 28/12/2026

## Tài sản gốc

- Nguồn: `workspace/lumiel-production/assets/logo/official-tri/tri-van-phong-chinh-thuc-goc.png`
- Kích thước: 1671 x 941
- SHA-256: `1a950028a202c5fc2b33736eb731f83e9834de2731cedf948c0a3244b4020423`
- Nguyên ảnh, không vẽ lại, không cắt phòng, chữ, CEO, quả cầu TRI hay đài phun nước.

## Bản web tối ưu

- Đường dẫn website: `public/assets/tri-office-official.webp`
- Kích thước: 1671 x 941, cùng tỷ lệ và toàn khung với ảnh gốc.
- Dung lượng: 674.082 byte, giảm từ 3.194.139 byte.
- SHA-256: `463ef11a3984e5e64ac71c7afb0ecef60d589051b87980d8630a603547a1edaf`
- Định dạng WebP chất lượng 94, kiểm tra trực quan chữ phòng, CEO, quả cầu và đài phun rõ.
- File nhị phân được tải riêng qua GitHub web lên nhánh `feature/tri-ui-2026-12-27`; bản đẩy văn bản không chứa file nhị phân này.

## Giao diện và tương tác

- Mục Văn phòng TRI nổi bật toàn khung, ảnh `object-fit: contain`, tỷ lệ 1671/941, không dùng `cover`.
- Điện thoại xem toàn cảnh trong khung, có Phóng to ảnh và Toàn màn hình giữ nguyên tỷ lệ.
- Mười ba vùng bấm trong suốt đặt đúng CEO và mười hai phòng trong ảnh: TRI LOVE, TRI CONNECT, TRI ONBOARDING, TRI WISDOM, TRI CREATION, TRI ACADEMY, TRI MEDITATION, TRI LOVEHUB, TRI TECHNOLOGY, TRI ECONOMY, TRI AGENT LAB, TRI STEWARDSHIP.
- Vùng bấm dùng được bằng chạm, chuột và bàn phím Tab, Enter, Escape; có nhãn truy cập, `aria-controls`, `aria-expanded` và viền vàng khi rê chuột, chạm hoặc focus.
- Panel dưới ảnh mở sứ mệnh, việc có thể hỗ trợ, mẫu nhiệm vụ, ranh giới và cách đồng hành, không che ảnh.
- Hero và Sáu Sứ Mệnh Hành Động ngay dưới Hero giữ nguyên; ba dòng song ngữ đã gỡ trước đó không quay lại.
- Trang công khai không thêm cảnh báo trạng thái. Trạng thái kỹ thuật trung thực vẫn ở Admin, Agent Admin và hồ sơ kiểm toán.

## Khóa kỹ thuật và cổng

- UI ONLY độc lập hostname, preview guard, biểu mẫu khóa, cấu hình backend null, CSP connect-src same-origin, Agent Run và MCP khóa cứng giữ nguyên.
- Không merge, không production, không backend, không dữ liệu thật, người thật, quà hay tiền trong vòng này.
- Mã giao diện thay đổi sau GATE 1 và GATE 2 HOLD, cần đánh giá lại cổng bị ảnh hưởng trên commit cuối và Tri xác nhận bản cuối trước GATE 3.
