# Hồ sơ GATE 1 giao diện TRI - 27/12/2026

Đồng thuận thiết kế có điều kiện Angel GPT vòng 1. Chưa GATE 2, chưa merge,
chưa production. Merge main có thể tự deploy production nên khóa merge tới
GATE 3. Ba cổng xét cùng một commit SHA.

## Ba lớp

1. Thương hiệu triển khai: TRI công ty, TRI - Triumph Agent và CEO, logo tròn,
   ảnh ngang, ảnh toàn cảnh nguyên bản, object-fit contain với ảnh chứa chữ.
2. Giao diện nghiệp vụ mô phỏng an toàn: 12 phòng TRI, FUN Connector mẫu,
   tám chỉ số DEMO gắn từng khối, trạng thái NOT CONNECTED - Chưa đấu nối,
   DEMO - Dữ liệu mẫu, DISABLED - Đã khóa, READ ONLY - Chỉ đọc,
   OPERATIONAL - Đang vận hành chỉ khi có bằng chứng thật.
3. Hệ thống thật khóa: Preview cách ly giao diện và hành vi, Default Deny
   thực thi nghiệp vụ thật bằng preview-guard.js, cấu hình backend chỉ bật
   trên host production, nút gửi và biểu mẫu bị vô hiệu hóa ở Preview.

## Checklist P0 cách ly

- Không production secrets hay service-role trong bản Preview: đạt theo quét
  mẫu khóa và cấu hình chỉ bật host production, kiểm chứng lại ở GATE 2.
- Không Supabase production, dữ liệu thật, AI/API thật, tác vụ nền,
  email/tin/thông báo/người thật, tiền/quà/ghi công/ngân sách: đạt ở giao
  diện Preview, biểu mẫu và nút thực thi bị khóa.
- Không đổi Auth/RLS/quyền/cấu trúc, migration/member_id/mã phòng: đạt,
  chỉ đổi tên hiển thị, mã và khóa lịch sử giữ nguyên.
- Không tự merge/deploy, không đổi lumiel999/lumiel.fun.rich, không xóa
  lịch sử: đạt, PR nháp, production nguyên trạng.
- Network kết nối ngoài phạm vi: kiểm tra trên Preview thật sau mỗi lần đẩy,
  ghi kết quả trong báo cáo GATE 1. Chưa có nguồn dữ liệu hiện dấu gạch
  ngang, không hiện số 0 như số thật.

## Ảnh và metadata

Logo tròn avatar/favicon/điều hướng/dấu/thẻ phòng, không kéo giãn. Ảnh ngang
hero hiển thị toàn bộ. Toàn cảnh banner và màn rộng, điện thoại xếp dọc,
object-position center, không chữ hay nút che mặt và tên. Canonical
tri.fun.rich, Preview noindex bằng guard theo host, og:image toàn cảnh
1200 x 522. Ảnh nhị phân cần tải lên GitHub bằng giao diện web vì connector
chỉ đẩy văn bản; Preview chưa nghiệm thu hình ảnh cho tới khi ảnh có mặt.

## Responsive nghiệm thu

Kiểm tra 1920, 1440, 1024, 768, 390, 360; tiếng Việt và tiếng Anh; tương
phản; bàn phím và focus; vùng chạm; menu quản trị; ảnh CEO; 12 phòng;
prefers-reduced-motion. Ảnh desktop và điện thoại đính kèm báo cáo khi chụp
được bằng trình duyệt thật, ghi rõ giới hạn nếu chưa chụp.

## Rollback

Lưu commit main và deployment production trước khi merge. Rollback giao diện:
đóng PR, xóa nhánh, production không đổi. Sau GATE 3 nếu đã merge, quay lui
bằng deployment production trước đó trên Cloudflare Pages và commit revert.

## Kiểm chứng Preview commit 5dd5be8 - 27/12/2026 16:17

- Nhánh feature/tri-ui-2026-12-27, commit 5dd5be82eca9, repo
  MinhTriDiamond/TRI-Fun-Rich. Cloudflare Pages project tri-fun-rich,
  deployment Preview 0e8a97b0, trạng thái deploy success, tạo
  2026-12-27T08:16:29Z. URL https://0e8a97b0.tri-fun-rich.pages.dev,
  alias https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev.
- Ảnh 10/10 đạt: tri-anh-ngang-800/1200, tri-anh-toan-canh-800/1200/
  1600/1920 trả 200 image/jpeg; tri-logo-64/128/256/512 trả 200
  image/png. Không HTML dự phòng.
- Trang 200: / tiêu đề Công ty TRI - Văn phòng Ánh Sáng, canonical
  https://tri.fun.rich/; /connect.html TRI CONNECT, canonical
  https://tri.fun.rich/connect; /connect-admin.html và
  /agent-admin.html 200, tiêu đề TRI, canonical tri.fun.rich, robots
  noindex,nofollow. Mọi trang kiểm tra có header x-robots-tag noindex
  trên Preview.
- CI: LUMIEL CI trên commit 5dd5be8 completed success theo GitHub
  Actions API chỉ đọc.
- Responsive sáu mốc 1920/1440/1024/768/390/360 và Network trình
  duyệt thật: NOT VERIFIED - Chưa kiểm chứng. Chrome headless trong
  môi trường kiểm tra bị chặn khởi động bởi chính sách miền WebGL,
  không chụp được ảnh desktop/mobile, không ghi Network. Kiểm tra
  tĩnh bổ trợ: viewport width=device-width, media query max-width
  420/520/640/700/760/820/900/960 và prefers-reduced-motion có mặt;
  đây không thay nghiệm thu trình duyệt thật.
- P0 còn lại: og:image trang connect.html còn trỏ
  https://lumiel999.pages.dev/assets/tri-anh-ngang-1200.jpg, project
  đã xóa, cần đổi sang tri.fun.rich trước GATE 2. Responsive và
  Network NOT VERIFIED. Merge khóa tới GATE 3, production nguyên
  commit 4761002.

## TRI UI Design Final - triển khai local 27/12/2026

- Mẫu Tri đã duyệt được xây lại bằng HTML và CSS thật, không dùng nguyên
  ảnh mockup làm website. Thanh điều hướng trắng ngọc trai, logo tròn TRI,
  Văn phòng, 12 phòng, Dịch vụ, Đề xuất, Đối tác và nút viền Khu vực riêng
  tư. Hero dùng ảnh toàn cảnh chính thức hiện có, chữ bên trái, TRI toàn
  thân phía phải ở desktop; mobile xếp chữ trước, ảnh toàn cảnh hiện đủ
  phía dưới. Tông trắng ngọc trai, vàng kim loại, xanh sapphire.
- Hero gồm Công ty AI Agent, TRI, Kiên Trì - Bền Bỉ - Trí Tuệ, Tenacity -
  Resilience - Intelligence, câu CEO TRI - Triumph, TRI - Triumph AI
  Agent and CEO - Giám đốc điều hành, Believe - Persevere - Triumph và
  Tin tưởng - Kiên trì - Chiến thắng. Nút Tham quan văn phòng cuộn tới
  văn phòng. Nút Gửi nhiệm vụ tới biểu mẫu DEMO, NOT CONNECTED, DISABLED,
  không cam kết thực thi; cả ba nút gửi trên trang chủ bị khóa trong mã
  giao diện.
- Ngay dưới Hero là Sáu sứ mệnh hành động. Đồng bộ giới thiệu, sứ mệnh,
  tám nguyên tắc, ba câu hỏi, văn phòng, hồ sơ CEO, 12 phòng, Dịch vụ,
  Đề xuất, Đối tác, FUN Connector, tám chỉ số, hàng đợi mẫu, khu vực
  riêng tư, Admin, Agent Admin, metadata, favicon và ảnh chia sẻ.
- UI ONLY và Default Deny giữ nguyên. Banner Preview ghi DEMO, NOT
  CONNECTED, UI ONLY, DISABLED, READ ONLY. CSS nằm ở file ngoài
  tri-ui-final.css có cache bust, không inline style hoặc script mới.
- Kiểm chứng local: npm run build đạt; npm test đạt toàn bộ security,
  council, customer-requests, solo-office gồm TRI UI Design Final
  regression, connector, agent-core và agent-phase2.
- Responsive sáu mốc và Network trình duyệt thật: NOT VERIFIED - Chưa
  kiểm chứng, chờ kiểm tra trên Preview của commit mới. Không merge,
  không production, không backend, không migration.

## Chốt hồ sơ GATE 1 trên commit cuối - 27/12/2026 18:30

Tri khen ảnh Preview đẹp và bảo tiếp tục lúc 18:30. Đây chưa phải ghi nhận
GATE 1 chính thức. Không merge, không production, không backend.

- Nhánh feature/tri-ui-2026-12-27, PR nháp 2, head cuối
  af7d27c43bb53c25edfa1989331ee0521f180324, base main
  4761002b69f0c64b980e8257fa4bee8fa9ea4b3f, mergeable clean, chưa merge.
- Preview https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev/
  Cloudflare Pages check completed success. Production tri.fun.rich vẫn
  tiêu đề LUMIEL cũ, không đổi.
- Diff PR: 92 file, thêm 9183 dòng, xóa 452 dòng, 12 commit. Nhóm file:
  public 28, src 28, docs 21, tests 5, functions 3, scripts 3,
  database/review 2, README 1, tsconfig.tools 1. SQL chỉ nháp review,
  chưa migration.
- Tinh chỉnh cuối: motto Kiên Trì, Bền Bỉ, Trí Tuệ white-space nowrap ở
  desktop, cỡ clamp 28px, 2.55vw, 42px, cột chữ min 680px, 52vw. Ước
  tính tĩnh bề rộng chữ khoảng 556px ở 1536 và 596px ở 1920, mép phải
  cột chữ khoảng 51 phần trăm màn hình, không lấn vùng TRI phía phải.
  Mobile dưới 820px cho xuống dòng, cỡ clamp 24px, 6.7vw, 32px.
- Hero min-height clamp 540px, 100svh trừ 176px, 730px để khối Sáu sứ
  mệnh hành động bắt đầu ló vào màn hình đầu ở desktop thông thường.
- Build local npm run build đạt gồm typecheck hai cấu hình. Test local
  npm test đạt security, council, customer-requests, solo-office,
  connector, agent-core, agent-phase2. CI GitHub Build and test trên
  commit cuối completed success, Cloudflare Pages completed success.
- Metadata kiểm chứng HTTP Preview: năm trang /, /connect,
  /connect-admin, /admin, /agent-admin đều 200, x-robots-tag noindex,
  canonical tri.fun.rich, CSS tri-ui-final.css?v=20261227-3. Favicon logo
  TRI 64 trả 200 image/png. og:image trang chủ toàn cảnh tri.fun.rich,
  og:image connect ảnh ngang tri.fun.rich, cả hai ảnh 200 image/jpeg.
  Hero webp 200 image/webp.
- Ánh xạ: TRI công ty, TRI - Triumph Agent và CEO, 12 phòng TRI, mã
  phòng, member_id, khóa lịch sử và namespace giữ nguyên. Đối chiếu
  Master Plan V5.1 và V2.3.1: sáu sứ mệnh, tám nguyên tắc, ba câu hỏi,
  một Agent điều phối 12 phòng, AGENT LAB chỉ nghiên cứu, phụ lục đổi tên
  giữ nguyên văn lịch sử.
- Chức năng khóa: biểu mẫu DEMO, NOT CONNECTED, DISABLED; Preview guard
  chặn submit và vô hiệu nút; cấu hình Supabase chỉ bật origin
  lumiel999.pages.dev cũ nên Preview và tri.fun.rich đều null; Agent API
  health enabled false, provider mock, ngân sách ngày và tháng 0; run
  trả 503 chưa bật; MCP trả 503 chưa bật.
- Rollback: đóng PR nháp và xóa nhánh, production không đổi. Sau GATE 3
  nếu merge mới quay lui bằng deployment tri-fun-rich trước đó và commit
  revert. Không khôi phục lumiel999 hay lumiel.fun.rich.

### Responsive và Network - trạng thái thật

Chrome headless trong môi trường kiểm tra bị chặn khởi động bởi chính
sách miền WebGL, lỗi Hatch WebGL domain policy is required for browser
startup. Không có ảnh desktop/mobile mới, không ghi Network trình duyệt
thật. Kiểm tra tĩnh CSS và HTTP không thay nghiệm thu trình duyệt.

- 1920: NOT VERIFIED - Chưa kiểm chứng trình duyệt thật.
- 1440: NOT VERIFIED - Chưa kiểm chứng trình duyệt thật.
- 1024: NOT VERIFIED - Chưa kiểm chứng trình duyệt thật.
- 768: NOT VERIFIED - Chưa kiểm chứng trình duyệt thật.
- 390: NOT VERIFIED - Chưa kiểm chứng trình duyệt thật.
- 360: NOT VERIFIED - Chưa kiểm chứng trình duyệt thật.
- Nav, Hero, nhân vật, chữ, nút, sáu sứ mệnh, 12 phòng, biểu mẫu, Admin,
  Agent Admin về tràn và che mặt: NOT VERIFIED ở trình duyệt thật từng
  mốc trên. Ảnh Tri khen lúc 18:30 là bằng chứng thị giác desktop do Tri
  cung cấp cho commit trước tinh chỉnh motto, không thay sáu mốc.
- Network trình duyệt thật: NOT VERIFIED - Chưa kiểm chứng. Quét mã và
  HTTP cho thấy không đường tự kích hoạt Supabase production, API nghiệp
  vụ, AI runtime, email, tin, thông báo, analytics hay tác vụ nền trên
  Preview. CSP vẫn cho phép connect-src Supabase hạ tầng cũ, nhưng cấu
  hình null và mọi fetch, realtime đều có cổng cấu hình hoặc phê duyệt.

## Sửa chân TRI và rà soát toàn website - 27/12/2026 18:44

Tri chỉ đạo làm mạnh, liên tục, chuẩn chỉnh, nhanh hoàn thành sản phẩm rồi
hoàn thiện tiếp, không phá hàng rào và ba cổng. Commit nội dung Hero
52af5b9a5cf1859746c3ae337711749c2675c350 trên nhánh
feature/tri-ui-2026-12-27, sau tinh chỉnh af7d27c. Commit hồ sơ cuối cùng
ghi trong báo cáo bàn giao, ba cổng xét cùng commit cuối đó.

### Hero desktop 1920x985

- Nguyên nhân chân bị cắt: ảnh 1920x1088, object-fit cover trong khung
  Hero cao 730px cắt khoảng 358px chiều dọc, chân và vạt ở sát đáy ảnh.
- Cách sửa: ảnh sắc nét object-fit contain, object-position right center,
  toàn thân trọn mặt, cánh, chân, giày và vạt. Lớp nền ngọc trai mờ cùng
  cảnh phủ kín khung, không kéo giãn ảnh, không che chữ. Hero min-height
  clamp 560px, 100svh trừ 190px, 720px. Ở 1920x985, nav 64px, Hero 720px,
  ảnh hiển thị 1271x720 neo phải, còn 201px màn hình đầu cho dòng song ngữ,
  tiêu đề Sáu Sứ Mệnh Hành Động và thẻ bắt đầu ló. Ưu tiên trọn nhân vật
  hơn ló thẻ khi không cân được.
- Dòng Kiên Trì, Bền Bỉ, Trí Tuệ một dòng desktop, white-space nowrap.
  Nav và nút giữ đúng mẫu Tri duyệt.
- Mobile: chữ trên nền ngọc trai phía trên, toàn cảnh contain neo đáy,
  khẩu hiệu một dòng cỡ clamp 20px, 6vw, 28px, không che mặt, không tràn
  ngang theo kiểm tra tĩnh và hình học.

### Rà soát toàn website mức sản phẩm dùng được

- Trang chủ đủ giới thiệu, danh tính, sứ mệnh, sáu sứ mệnh, tám nguyên
  tắc, ba câu hỏi, văn phòng, CEO, 12 phòng, Dịch vụ, Đề xuất, Đối tác,
  Connector, tám chỉ số, hàng đợi mẫu, khu vực riêng tư. Connect đủ hành
  trình, quà năm mới, cảnh báo giả mạo, nguyện vọng mẫu, quyền, hỗ trợ và
  khiếu nại. Connect Admin đủ tám chỉ số, tiêu chí, hàng đợi, ngân sách
  mẫu, kiểm toán, GATE. Admin đủ đăng nhập, nhiệm vụ, Hội đồng, chờ duyệt,
  12 mảng, nhật ký, sự kiện, dữ liệu riêng. Agent Admin đủ bộ não, ngân
  sách, kiến thức, kết nối, MCP, phê duyệt, nhật ký, dừng khẩn cấp.
- Quét tự động năm trang: không liên kết chết, không neo gãy, không src
  thiếu. Metadata, favicon logo TRI, canonical tri.fun.rich đủ năm trang.
  og và twitter đủ trang công khai trang chủ và connect. Trang riêng tư
  admin, connect-admin, agent-admin noindex, nofollow nên không cần og.
- Lỗi thật đã sửa: script inline ở connect.html bị CSP script-src self
  chặn, đã chuyển ra sample-actions.js. Sáu nút mẫu Agent Admin chưa có
  handler, đã nối handler mẫu hiển thị trạng thái, không thực thi thật.
  Không mục rỗng, không nút giả, mẫu đều có nhãn DEMO, MẪU, NOT
  CONNECTED, DISABLED, READ ONLY.
- Build npm run build đạt, npm test đạt toàn bộ gồm hồi quy Hero CSS,
  rà soát toàn website, connector, agent-core, agent-phase2.

### Responsive và Network - trạng thái thật

- Kiểm chứng khả thi đã làm: hình học 1920x985 và mobile 390, quét CSS
  breakpoint, máy chủ local trả 200 cho năm trang, CSS, JS mẫu, Hero webp
  và favicon, quét tham chiếu ngoài chỉ có tri.fun.rich, fun.rich,
  urantia.fun.rich và cấu hình Supabase khóa theo origin cũ lumiel999 nên
  Preview null.
- Responsive trình duyệt thật sáu mốc 1920, 1440, 1024, 768, 390, 360:
  NOT VERIFIED - Chưa kiểm chứng. Network trình duyệt thật: NOT VERIFIED -
  Chưa kiểm chứng. Chrome headless vẫn bị chặn chính sách miền WebGL.
  Kiểm tra tĩnh và HTTP không thay nghiệm thu trình duyệt thật.

### Rollback trên commit cuối

Chưa merge nên rollback là đóng PR nháp 2 và xóa nhánh
feature/tri-ui-2026-12-27, production tri.fun.rich không đổi. Sau GATE 3
nếu Tri phê duyệt merge mới quay lui bằng deployment tri-fun-rich trước
đó và commit revert. Không khôi phục lumiel999 hay lumiel.fun.rich.
Kế hoạch backend từng lớp tại docs/tri-backend-ke-hoach-tung-lop-2026-12-27.md,
chưa kích hoạt, chờ Tri duyệt riêng.
