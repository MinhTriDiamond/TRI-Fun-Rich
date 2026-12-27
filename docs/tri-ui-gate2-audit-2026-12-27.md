# Kiểm toán GATE 2 giao diện TRI - chín nhóm - 27/12/2026

Đồng thuận thiết kế có điều kiện Angel GPT. Chưa GATE 2 PASS, chưa merge,
chưa production. P0 chưa đạt hoặc chưa kiểm chứng thì chưa qua GATE 2.
Ba cổng xét cùng một commit SHA.

## Ba điều kiện bắt buộc

1. UI ONLY độc lập môi trường: kể cả sau khi giao diện lên production
   tri.fun.rich, nghiệp vụ thật vẫn khóa tới vòng backend được Tri duyệt
   riêng. Production không tự bật nghiệp vụ thật.
2. Mọi đường thực thi kế thừa LUMIEL bị Default Deny ở Preview và UI ONLY,
   khóa cả giao diện và đường thực thi, kiểm tra Network.
3. Git Integration hai mốc thời gian ở mục A09. Merge main khóa tới GATE 3.

## Bảng đường thực thi kế thừa

| Đường | Tồn tại | Khóa | Cách chứng minh |
| --- | --- | --- | --- |
| Kết nối GitHub/Cloudflare/Supabase/Lovable/ANGEL AI | Client mặc định tắt | UI ONLY, không khóa thật | Mã connectors mặc định tắt, test agent-phase2 |
| Phiên đăng nhập và quản trị | Trang admin mẫu | Preview guard khóa biểu mẫu | Kiểm tra Preview thật, Network |
| Tác vụ nền và script | Script local, không chạy trên Preview | Không lịch, không khóa thật | Rà soát repo, không workflow chạy nền |
| API cũ và serverless functions | functions/api/agent, mcp | Mặc định khóa AGENT_API_ENABLED, xác thực quản trị | Mã health/run/mcp, test |
| Realtime và hiện diện | Mã realtime, cấu hình chỉ host production | Preview không cấu hình, NOT CONNECTED | config.js theo host, Network Preview |
| Biểu mẫu khách và đối tác | Có trên trang chính | Preview guard vô hiệu hóa gửi | Kiểm tra Preview thật |
| Connector tiếp cận/gửi tin/quà/ngân sách | Chỉ mẫu | DISABLED, không nút thực thi thật | connect-admin DEMO từng khối |
| Hội đồng và khách hàng | Mã và trang quản trị | UI ONLY, không gửi thật ở Preview | Rà soát mã, Network |
| Thông báo email/tin | Không đấu nối | Default Deny | Không khóa, không dịch vụ gửi trong Preview |

Network Preview: kiểm tra sau mỗi lần đẩy, ghi trong báo cáo. Chưa chụp
Network bằng trình duyệt thật thì ghi NOT VERIFIED - Chưa kiểm chứng.

## Chín nhóm kiểm toán

- A01 Nhận diện và ba tài sản: PASS WITH CONDITIONS - Đạt có điều kiện.
  Logo tròn, ảnh ngang, toàn cảnh nguyên bản ở local; ảnh nhị phân chưa có
  trên Preview vì connector chỉ đẩy văn bản, cần tải lên GitHub web.
- A02 Một Agent và 12 phòng: PASS - Đạt. Một TRI - Triumph điều phối 12
  phòng TRI, không trưởng phòng, không avatar riêng, AGENT LAB chỉ nghiên cứu.
- A03 Master Plan và V2.3.1: PASS WITH CONDITIONS - Đạt có điều kiện.
  Sứ mệnh, sáu sứ mệnh, tám nguyên tắc, ba câu hỏi đối chiếu; mô tả phòng
  theo chức năng chính thức, phụ lục đổi tên giữ lịch sử V2.3.1.
- A04 Connector và giới hạn: PASS WITH CONDITIONS - Đạt có điều kiện.
  Tám chỉ số DEMO đúng tên plan, tách Acquisition, Service, Official
  Connector, thực thi DISABLED.
- A05 Code diff và định danh: PASS - Đạt. Chỉ đổi tên hiển thị, không đổi
  mã phòng, member_id, khóa, namespace, migration hay cấu trúc.
- A06 Bảo mật, cách ly, Default Deny: PASS WITH CONDITIONS - Đạt có điều
  kiện. Preview guard, cấu hình chỉ host production, noindex Preview;
  Network trình duyệt thật còn NOT VERIFIED - Chưa kiểm chứng.
- A07 Quản trị, dữ liệu mẫu, trung thực: PASS - Đạt. UI Only, NOT
  CONNECTED, DEMO, DISABLED, READ ONLY song ngữ, không số thật giả.
- A08 Build, test, responsive, accessibility, metadata: PASS WITH
  CONDITIONS - Đạt có điều kiện. Build và test local đạt, canonical
  tri.fun.rich; ảnh desktop/điện thoại và sáu mốc responsive còn chờ chụp
  trình duyệt thật, CI từ xa chưa có trạng thái kiểm chứng.
- A09 Production, LUMIEL cũ, rollback: NOT VERIFIED - Chưa kiểm chứng.
  Xem hai mốc Git Integration dưới đây.

## Git Integration hai mốc thời gian

- Lúc 15:41 ngày 27/12/2026: tri-fun-rich nối MinhTriDiamond/TRI-Fun-Rich
  main, domains tri-fun-rich.pages.dev và tri.fun.rich. lumiel999 còn tồn
  tại, nối cùng repo_id 1509435838, repo_name lịch sử LUMIEL, main, cả hai
  deployments_enabled và production_deployments_enabled bật, domains
  lumiel999.pages.dev và lumiel.fun.rich. Merge main khi đó có nguy cơ
  deploy cả hai project.
- Sau 15:56 ngày 27/12/2026: Cloudflare API chỉ còn tri-fun-rich cho repo
  này, lumiel999 không còn tồn tại, truy vấn trả Project not found. Kiểm
  chứng lại danh sách project cùng ngày xác nhận không còn lumiel999.
  Chưa xác định ai xóa hoặc thay đổi giữa hai mốc, không suy đoán, không tự
  khôi phục, xóa thêm, đổi DNS hay cấu hình.
- lumiel.fun.rich: DNS còn phân giải tại thời điểm kiểm tra, nhưng project
  gắn domain không còn trong danh sách. Phân biệt DNS, domain gắn và
  project đã xóa. Không tuyên bố bảo toàn lumiel999 hay lumiel.fun.rich khi
  chưa kiểm chứng lại bằng nguồn đáng tin cậy chỉ đọc trước merge.
- Merge main hiện chỉ bằng chứng kích hoạt tri-fun-rich, vẫn khóa tới
  GATE 3. Phương án trình Tri trước GATE 3 gồm xác nhận trạng thái
  lumiel999 và lumiel.fun.rich, quyết định khôi phục hay chấp thuận thay
  đổi, lưu commit và deployment rollback của tri-fun-rich.

## Rollback

Production tri-fun-rich hiện commit 4761002, deployment 2cc5da4d. Rollback
trước merge: đóng PR nháp, xóa nhánh. Sau GATE 3 nếu merge: quay lui
deployment production trước đó và commit revert. Rollback lumiel999 chỉ xét
sau khi Tri xác nhận trạng thái và phương án, không tự khôi phục.
