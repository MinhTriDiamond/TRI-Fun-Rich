# Kế hoạch backend TRI từng lớp - trình Tri duyệt riêng - 27/12/2026

Trạng thái: CHƯA KÍCH HOẠT. Tài liệu này là kế hoạch để Tri duyệt riêng từng
lớp, không cấp quyền merge, production, migration, khóa thật, người thật,
quà hay tiền. Ba cổng GATE 1, GATE 2, GATE 3 và Hiến pháp AI Agent giữ
nguyên. Ngân sách 0 USD chặn API trả phí cho tới khi Tri chốt trần riêng.
Mỗi lớp chỉ mở khi lớp trước có bằng chứng kiểm chứng và Tri phê duyệt
đúng phạm vi, kèm rollback đã viết trước.

Nguyên tắc xuyên suốt: một TRI - Triumph điều phối 12 phòng chức năng,
workflow định trước cho việc nhạy cảm, vòng lặp Agent chỉ cho việc mở có
giới hạn, con người phê duyệt tiền, quyền, xóa dữ liệu, gửi ra ngoài và
đổi hệ thống thật. Bí mật chỉ ở phía server, khóa riêng từng dịch vụ,
quyền tối thiểu, Tri thu hồi bất cứ lúc nào.

## Lớp 0 - Quản trị, cổng và bằng chứng

- Mục tiêu: sổ đăng ký quyết định, Capability Status sáu mức, nhật ký kiểm
  toán chống sửa xóa, Emergency Stop theo phạm vi.
- Phê duyệt: Tri duyệt danh mục quyết định và người giữ quyền dừng khẩn cấp.
- Kiểm chứng: mọi hành động nhạy cảm có mã quyết định, phiên bản chính
  sách, chủ thể, thời điểm UTC, lý do.
- Rollback: đóng toàn bộ công tắc thực thi, giữ kiểm toán và đối soát.

## Lớp 1 - Danh tính và xác thực quản trị

- Mục tiêu: đăng nhập quản trị, MFA, danh sách quản trị, phiên hết hạn,
  giới hạn tần suất. Đăng ký công khai vẫn khóa.
- Phê duyệt: Tri duyệt danh sách quản trị và chính sách mật khẩu, MFA.
- Kiểm chứng: người ngoài danh sách bị từ chối ở backend, không chỉ ẩn nút.
- Rollback: khóa endpoint quản trị, thu hồi phiên, production giao diện
  không đổi.

## Lớp 2 - Dữ liệu Supabase, RLS và GRANT

- Mục tiêu: migration trí nhớ Agent, kho kiến thức, hàng đợi phê duyệt,
  ngân sách, kiểm toán; RLS bật, thu hồi public, anon, authenticated;
  GRANT rõ ràng cho service_role theo chính sách Supabase mới.
- Phê duyệt: Tri duyệt riêng từng migration và danh sách bảng.
- Kiểm chứng: chạy trên database thử nghiệm trước, kiểm tra proacl, RLS,
  sao lưu và khôi phục thử.
- Rollback: migration ngược đã viết sẵn, sao lưu JSON độc lập ngoài repo.

## Lớp 3 - API phía server

- Mục tiêu: Cloudflare Pages Functions health, run, MCP mặc định tắt,
  xác thực quản trị, giới hạn kích thước và tần suất, khóa bí mật trong
  biến môi trường Cloudflare.
- Phê duyệt: Tri bật từng endpoint riêng, không bật toàn bộ cùng lúc.
- Kiểm chứng: Preview cách ly trả đúng trạng thái tắt, run và MCP 503 khi
  chưa bật, không lộ khóa trong phản hồi hay nhật ký.
- Rollback: tắt biến kích hoạt, endpoint về 503, giao diện vẫn chạy mẫu.

## Lớp 4 - Bộ não Gemini và Cost Governor

- Mục tiêu: Google API Project riêng, khóa riêng, trần ngày và tháng,
  giới hạn token, lượt gọi, retry, dừng an toàn khi chạm trần.
- Phê duyệt: Tri chốt trần, đề xuất 0,5 USD mỗi ngày và 10 USD mỗi tháng,
  tự tạo khóa và đặt bí mật, không gửi khóa qua chat.
- Kiểm chứng: ngân sách 0 chặn lời gọi trả phí, chạm trần dừng và báo cáo,
  chi phí đối soát với hóa đơn nhà cung cấp.
- Rollback: trần về 0, bộ não về Mock, không ảnh hưởng giao diện.

## Lớp 5 - Kiến thức và trí nhớ

- Mục tiêu: ANGEL AI MCP chỉ đọc ask_angel và search_knowledge bằng khóa
  riêng, kho riêng TRI chỉ nguồn đã duyệt kèm trích nguồn, trí nhớ bảy
  loại có phân quyền, mục đích, thời hạn lưu và xóa.
- Phê duyệt: Tri duyệt danh sách nguồn đầu tiên và chính sách lưu giữ.
- Kiểm chứng: nguồn chưa duyệt không trả về, không sao chép trí nhớ người
  dùng ANGEL AI, nội dung truy xuất không thành quyền thực thi.
- Rollback: ngắt MCP, kho về Mock, thu hồi nguồn theo từng mục.

## Lớp 6 - Công cụ, MCP và kết nối ngoài

- Mục tiêu: GitHub, Cloudflare, Supabase, Lovable bằng khóa riêng quyền
  tối thiểu, mặc định tắt, bật từng kết nối, đọc và soạn nháp tự làm trong
  phạm vi, merge, deploy, migration, xóa, DNS, publish luôn chờ Tri duyệt.
- Phê duyệt: Tri cấp từng khóa và phạm vi riêng.
- Kiểm chứng: công cụ lạ mặc định REVIEW, kiểm tra lại quyền tại thời
  điểm thực thi, nhật ký mọi lần gọi.
- Rollback: thu hồi khóa từng dịch vụ, công cụ về tắt.

## Lớp 7 - FUN Connector, quà và tài chính

- Mục tiêu: chỉ sau GATE 3, Pilot tối đa 5 người trưởng thành tự nguyện,
  tách Proposer, Approver, Treasury Operator, Reconciliation, giữ chỗ
  ngân sách nguyên tử, chống trùng, Emergency Stop, đối soát từng khoản.
- Phê duyệt: Tri chốt nguồn quỹ, ví hoặc tài khoản, người duyệt, người
  chuyển, phương thức, khu vực và cấp phạm vi tiền thật riêng.
- Kiểm chứng: Dry Run không tiền, Canary một người, đối soát 100 phần
  trăm, không ghi đè Official Connector.
- Rollback: dừng tiếp cận, đề xuất, giữ chỗ và chi tiền theo phạm vi, giữ
  kiểm toán và đối soát giao dịch treo.

## Lớp 8 - Quan sát, sao lưu và vận hành

- Mục tiêu: nhật ký lỗi, cảnh báo chi phí, sao lưu định kỳ, diễn tập khôi
  phục, báo cáo ngày, đo chất lượng, lỗi, khiếu nại, tỷ lệ con người cứu.
- Phê duyệt: Tri duyệt lịch sao lưu và kênh cảnh báo.
- Kiểm chứng: khôi phục thử thành công, cảnh báo chạm trần hoạt động.
- Rollback: về bản sao lưu gần nhất đã kiểm chứng.

## Lớp 9 - Mở dần và production

- Mục tiêu: Preview, canary nội bộ, nhóm nhỏ tự nguyện, rồi production
  theo GATE 4 riêng. Merge main chỉ khi Tri phê duyệt vì merge có thể tự
  deploy.
- Kiểm chứng: cùng một commit SHA cho ba cổng, responsive và Network
  trình duyệt thật đạt, rollback đã diễn tập.
- Rollback: deployment Cloudflare trước đó và commit revert, không khôi
  phục lumiel999 hay lumiel.fun.rich.

## Việc chưa làm và chờ Tri

Chưa migration, chưa khóa thật, chưa bật endpoint, chưa kết nối ngoài,
chưa người thật, chưa tiền thật, chưa merge, chưa production. Thứ tự đề
xuất khi Tri duyệt: Lớp 0, 1, 2, 3 trước, rồi 4, 5, 6, sau cùng 7, 8, 9
theo cổng tương ứng.
