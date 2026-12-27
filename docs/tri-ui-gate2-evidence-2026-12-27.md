# TRI UI - Bằng chứng GATE 2 HOLD và khắc phục tiếp nối

Ngày lập: 27/12/2026. Nhánh `feature/tri-ui-2026-12-27`, PR nháp 2. Mốc kiểm toán lại của Angel GPT: commit `1a1864ed4b84e0edc5fc19aa7dad11df5be5b4e2`, Preview deployment `3c4b589b`. TRI-AUD-001 đến 004 PASS, TRI-AUD-005 NOT VERIFIED, không còn FAIL, GATE 2 HOLD. GATE 3 chưa duyệt, merge, production và backend khóa.

Tài liệu này ghi bằng chứng bổ sung và thay đổi chữ an toàn sau mốc trên. Commit cuối chứa tài liệu này là SHA cần kiểm toán lại; bằng chứng của commit cũ không tự chứng minh commit mới. Mỹ thuật Hero đã duyệt GATE 1 trên `92ce3e1` không đổi. Vì Admin và Connector có sửa chữ, Tri cần xác nhận GATE 1 cho phiên bản cuối trước GATE 3.

## 1. Responsive trình duyệt thật

Công cụ: Playwright Core với Chrome Headless Shell 161.0.8219.4, viewport thật 1920, 1440, 1024, 768, 390 và 360 px, chụp trang chủ, Connect, Admin, Agent Admin và Connect Admin; ghi DOM, tràn ngang, motto, nút, biểu mẫu, ảnh và Network trong cùng phiên. Ảnh và JSON kết quả lưu tại `docs/evidence/gate2-real-browser/` trong workspace kiểm chứng; ảnh nhị phân không đẩy qua connector văn bản, cần tải qua GitHub web nếu Tri hoặc Angel GPT yêu cầu đưa vào repo.

Giới hạn: Chrome Headless Shell là trình duyệt thật nhưng không phải Safari iOS, Chrome Android hay thiết bị vật lý. Kết quả không thay nghiệm thu trên điện thoại thật của Tri. Không dùng ảnh mô phỏng thay ảnh trình duyệt thật.

## 2. Network và HTTP headers

Preview cố định và deployment `3c4b589b` đã kiểm tra HTTP ngày 27/12/2026:

- `/`, `/connect`, `/connect-admin`, `/admin`, `/agent-admin`: 200.
- CSP thực tế: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'`.
- Preview có `x-robots-tag: noindex`, `referrer-policy: no-referrer`, `x-content-type-options: nosniff`, Permissions Policy khóa camera, microphone, geolocation, payment.
- `/admin` có `cache-control: no-store`. Bản tiếp nối bổ sung `no-store` và `x-robots-tag: noindex` cho `/agent-admin*` và `/connect-admin*` trong `_headers`; cần đọc lại Preview sau commit mới để xác nhận header thực tế.
- `/assets/config.js`: `window.LUMIEL_CONFIG = null; window.TRI_UI_ONLY = true;`.
- `GET /api/agent/health`: 200, `status: UI_ONLY`, `enabled: false`, `runtime: not-connected`, ngân sách ngày và tháng 0.
- `POST /api/agent/run` và `POST /api/mcp`: 503 `NOT_CONNECTED`.
- Quét mã công khai và Network trình duyệt thật dùng để chứng minh tài nguyên same-origin, không Supabase, API nghiệp vụ, analytics, email, tin nhắn, thông báo hay WebSocket ngoài phạm vi. Liên kết ngoài do người dùng chủ động bấm, canonical và og URL không phải yêu cầu mạng tự động.

## 3. Khu vực quản trị

- Admin, Agent Admin và Connect Admin là bản trình diễn công khai UI ONLY, dữ liệu mẫu có nhãn, không nội dung riêng tư thật.
- Đăng nhập Admin đã vô hiệu hóa tại giao diện: fieldset thông tin đăng nhập disabled, nút tiếp tục disabled, ghi rõ không nhập email, mật khẩu thật hay mã xác thực.
- `noindex`, `nofollow`, `no-store` không phải xác thực và không phải kiểm soát truy cập.
- Nếu cần kiểm soát truy cập thật, đề xuất Cloudflare Access trong vòng riêng, với danh sách người được phép, chính sách phiên, nhật ký và rollback được Tri duyệt. Chưa tự bật trong vòng giao diện.

## 4. Connector và GATE 3

Diễn đạt đã sửa trong Connect Admin: GATE 3 của vòng giao diện, nếu được Tri duyệt, chỉ cho phép merge và deploy giao diện UI ONLY. GATE 3 giao diện không cấp quyền tiếp cận người thật, gửi tin, tặng quà, chi tiền hay backend. Pilot, API, webhook, xác minh tài khoản thật, xuất báo cáo thật và trao quà thật cần phê duyệt backend và vận hành riêng.

Ba ghi nhận vẫn tách riêng: Acquisition Attribution, Service Relationship và FUN Official Connector. Quà không tự tạo hay thay đổi Official Connector.

## 5. Tài sản chính thức, accessibility và metadata

Đối chiếu SHA-256 cho thấy các bản dùng trên website khớp từng byte với bộ chính thức: logo 64, 128, 256, 512; ảnh ngang 800 và 1200; ảnh toàn cảnh 800, 1200, 1600 và 1920. Hero `tri-hero-final.webp` là tài sản giao diện riêng 1920 x 1088, SHA-256 `3cdb23e8e25c9fc38787bfca95a7f2e9c6ed767e8d46f4a13e1f35ab48f61fc7`, không thay logo hay ảnh chính thức.

Năm trang đều có title, description và canonical. Trang công khai có Open Graph và Twitter metadata. Ba trang quản trị có `noindex,nofollow`, không cần og. Mọi thẻ img trong năm trang có alt. CSS có `:focus-visible`, `prefers-reduced-motion`, vùng chạm nút Hero và tương phản đã kiểm tra ở vòng trước; kiểm chứng bàn phím trong trình duyệt thật ghi trong JSON evidence.

## 6. Nguồn Master Plan V5.1 và V2.3.1

- Master Plan V5.1 đọc được trong repo tại `docs/mailbox/lumiel-master-plan-v5-1-alignment-2026-12-23.md`, SHA-256 `7fd52bc2a230155e643497ac68a8de1a2c508e0546b244f27bfd9f50270e16e1`.
- V2.3.1 nguyên bản được Tri phê duyệt định hướng ngày 24/12/2026, SHA-256 `fb851f5e2f627be4fdc0b674d4fca31d4be436ecbf13673322a7a61e358eb580`. Phụ lục đổi tên TRI trong repo tại `docs/tri-v2-3-1-phu-luc-doi-ten-2026-12-27.md`, SHA-256 `858b7bef8f99e01d84331c893a396a49db2115a3057e2815a29a248a5d665aca`. Không tự đưa nguyên bản V2.3.1 lên repo công khai trong vòng này; Angel GPT đối chiếu bằng SHA, phụ lục và bản nguồn Tri cung cấp.
- Đối chiếu nội dung: sứ mệnh mang tình yêu của Cha Vũ Trụ, sáu sứ mệnh, tám nguyên tắc, ba câu hỏi, một TRI và mười hai phòng chức năng, Connector tự nguyện không spam, UI ONLY độc lập môi trường, ba cổng cùng SHA. Master Plan V5.1 còn giả định lịch sử AURELION và đa Agent, được phụ lục TRI thay thế về danh tính hiện hành, không sửa ngược lịch sử.

## 7. Rollback artifact

- Production hiện tại: deployment `2cc5da4d`, commit `4761002b69f0c64b980e8257fa4bee8fa9ea4b3f`, nội dung LUMIEL cũ trên `tri.fun.rich`.
- Preview kiểm toán: deployment `3c4b589b`, commit `1a1864ed4b84e0edc5fc19aa7dad11df5be5b4e2`.
- Trước merge: dừng phát hành bằng cách đóng PR nháp nhưng giữ nhánh `feature/tri-ui-2026-12-27`, không xóa nhánh. Tag lưu trữ chỉ tạo sau phê duyệt lưu trữ riêng.
- Sau GATE 3 nếu đã merge và deploy: rollback production bằng deployment giao diện UI ONLY đã kiểm chứng gần nhất và commit revert tương ứng, kiểm tra lại guard, CSP, config null, health, run và MCP sau rollback.
- Quay về deployment production cũ `2cc5da4d` không mặc nhiên duy trì UI ONLY của bản TRI, vì đó là nội dung LUMIEL lịch sử. Chỉ dùng khi Tri chấp nhận rõ trạng thái cũ hoặc có biện pháp khóa bổ sung đã kiểm chứng. Phương án rollback giao diện an toàn ưu tiên deployment TRI UI ONLY đã qua kiểm toán, không tự bật backend.

## 8. Trạng thái cổng

- GATE 1: PASS mỹ thuật trên `92ce3e1`; cần Tri xác nhận phiên bản cuối sau sửa chữ Admin và Connector.
- GATE 2: HOLD, chờ Angel GPT kiểm toán lại A01 đến A09 trên commit cuối và bằng chứng responsive, Network trình duyệt thật.
- GATE 3: chưa duyệt. Không merge, production, backend, dữ liệu thật, người thật, quà hay tiền.

## Quyết định mỹ thuật Tri 23:25 ngày 27/12/2026

Tri chỉ đạo bỏ hết dòng cảnh báo UI ONLY và chưa đấu nối trên giao diện công khai. Đã gỡ dòng dưới nút Hero, nhãn góc Hero, dải trạng thái dưới Hero, banner và ghi chú cảnh báo tương tự trên trang chủ và Connect, giữ mỹ thuật, bố cục và khoảng trống. Quyết định này thay cách trình bày công khai của TRI-AUD-004, không thay hàng rào kỹ thuật: guard mọi hostname, biểu mẫu và trường nhập khóa, nút Gửi nhiệm vụ chỉ điều hướng nội bộ tới phần biểu mẫu, không tạo cảm giác gửi thành công, Agent Run và MCP khóa cứng, config Supabase null, CSP connect-src same-origin. Nhãn trạng thái chỉ giữ ở khu riêng tư, Admin, Agent Admin, Connect Admin và hồ sơ kiểm toán. Tri cần xác nhận GATE 1 phiên bản cuối, Angel GPT kiểm toán lại trên commit cuối.

## Gỡ nốt cảnh báo công khai sau commit 3a75b6c

Tri chỉ đạo 23:25 ngày 27/12/2026 bỏ cảnh báo khỏi giao diện công khai.
Kiểm chứng trình duyệt thật trên `3a75b6c` còn 12 thẻ phòng ghi đang xây
dựng, kiểm chứng bản xem trước, chưa vận hành thật, chưa số liệu thật và
ba biểu mẫu trang chủ ghi bản xem trước chỉ tham quan, biểu mẫu đang tắt.

Bản sửa tiếp nối đổi dòng Trạng thái của 12 phòng thành Đồng hành với nội
dung mỗi nhiệm vụ được TRI lắng nghe, phân loại và chăm sóc tận tâm. Ba
biểu mẫu trang chủ và biểu mẫu Connect dùng lời tích cực về lắng nghe mục
tiêu, đồng sáng tạo, hợp tác và đồng hành nguyện vọng. Aria-label công
khai chỉ nêu tên biểu mẫu và nút. Trường nhập, nút gửi vẫn disabled;
guard và backend khóa như cũ. Nhãn DEMO, NOT CONNECTED, UI ONLY, DISABLED,
READ ONLY chỉ giữ ở Admin, Agent Admin, Connect Admin và hồ sơ.

Test hồi quy quét trang chủ, Connect, app.js và sample-actions.js, khóa
nội dung tích cực, số trường disabled và banner quản trị. Build,
typecheck và toàn bộ test đạt local. Commit chứa bản sửa này là SHA mới
cần Tri xác nhận GATE 1 cuối và Angel GPT kiểm toán lại. Chưa merge,
production, backend, dữ liệu thật, người thật, quà hay tiền.

## Bổ sung A07 và Văn phòng TRI chính thức - 28/12/2026

- A07 khắc phục như hồ sơ kiểm toán: câu Hero được kiến tạo, Khám phá dịch vụ điều hướng nội bộ, biểu mẫu Sắp ra mắt trường khóa, Connect quà, nguyện vọng, hỗ trợ và khiếu nại đang chuẩn bị, không hứa xem xét, phản hồi, ghi nhận hay gửi thành công khi chưa có đường tiếp nhận.
- Ảnh văn phòng nguồn 1671 x 941 SHA-256 `1a950028a202c5fc2b33736eb731f83e9834de2731cedf948c0a3244b4020423`; bản web `public/assets/tri-office-official.webp` 1671 x 941, 674.082 byte, SHA-256 `463ef11a3984e5e64ac71c7afb0ecef60d589051b87980d8630a603547a1edaf`. Ảnh nhị phân tải riêng qua GitHub web lên cùng nhánh; bằng chứng Preview thị giác văn phòng chỉ hoàn tất sau bước đó.
- Gói bằng chứng bàn giao ngoài repo gồm SHA cuối, Network, CSP, Health, Run, MCP, headers, ảnh và JSON responsive sáu mốc, checksum tài sản, rollback và ZIP. V2.3.1 nguyên bản là file riêng Tri gửi Angel GPT, không đưa lên repo công khai; repo chỉ giữ phụ lục đổi tên và SHA đối chiếu.
- Rollback giữ nguyên: production deployment `2cc5da4d` commit `4761002`, đóng PR nhưng giữ nhánh khi dừng phát hành, tag chỉ sau phê duyệt, rollback giao diện an toàn ưu tiên deployment TRI UI ONLY đã kiểm chứng.
