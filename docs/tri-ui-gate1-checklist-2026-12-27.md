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

## Sửa Hero phủ kín mép trái - 27/12/2026

- Commit Preview mới c128cd6848d155b9e6e5ce07a5f261ba7ae1f467 trên nhánh
  feature/tri-ui-2026-12-27, thay commit d872e1c cho vòng xét Hero này.
  Preview https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev/
  Không merge, không production, không backend.
- Nguyên nhân mảng trắng và mép dọc: lớp phủ ngọc trai 0,94 ở mép trái che
  cảnh nền, ảnh sắc nét contain neo phải bắt đầu khoảng một phần ba khung
  ở desktop rộng nên mép trái của ảnh hiện thành đường dọc.
- Cách sửa: lớp nền cùng cảnh trời, mây, núi, sông phủ liên tục toàn khung
  từ mép trái tới mép phải, mờ nhẹ 6px, không mờ trắng; lớp phủ sáng ngọc
  trai giảm còn 0,48 ở mép trái và chuyển dần về 0; ảnh sắc nét vẫn contain
  neo phải, trọn mặt, cánh, chân, giày, vạt, lâu đài trung tâm, không kéo
  giãn, không cắt chân; mask hòa mép trái ảnh sắc nét từ 32 đến 52 phần
  trăm khung, xóa đường mép dọc và hộp trắng cắt dọc. Chữ TRI, khẩu hiệu
  một dòng, câu CEO và nút nằm trên nền cảnh với lớp sáng chuyển dần và
  bóng chữ ngọc trai nhẹ. Nav và nút mẫu giữ nguyên.
- Mobile 390 và 360: cảnh nền phủ khung, lớp sáng chuyển dần từ trên,
  ảnh toàn cảnh contain neo đáy, mask desktop được gỡ, chữ phía trên
  không che mặt, khẩu hiệu một dòng, không tràn ngang theo kiểm tra tĩnh.
- Test hồi quy CSS mới khóa nền cảnh phủ toàn khung, mask hòa mép, lớp phủ
  không còn khối trắng 0,94 và mask mobile được gỡ. npm run build đạt,
  npm test đạt toàn bộ security, council, customer-requests, solo-office,
  connector, agent-core, agent-phase2. CSS cache bust 20261227-5.
- Kiểm chứng thị giác trình duyệt thật ở 1920, 1536, 390, 360: NOT
  VERIFIED - Chưa kiểm chứng bằng ảnh chụp trình duyệt trong môi trường
  này; đã mô phỏng ghép lớp bằng hình học ảnh và kiểm tra CSS tĩnh. Cần
  Tri hoặc trình duyệt thật xác nhận trên Preview commit c128cd6 trước
  khi chốt GATE.

## Sửa dứt điểm Hero mép trái - commit 92ce3e1, 27/12/2026

- Trình duyệt thật 1920 trên commit c128cd6 vẫn FAIL: cảnh bắt đầu khoảng
  590px, mảng kem trái và mép dọc rõ. Nguyên nhân thật: celestial.css có
  .hero::before với inset 0 0 0 50%, width 100vw, transform
  translateX(-50%). Quy tắc TRI ghi đè inset và background nhưng không ghi
  đè width và transform, nên lớp nền bị dịch nửa màn hình sang trái.
- Commit mới 92ce3e176d7301ae379759d908c2414ee43c7580 trên nhánh
  feature/tri-ui-2026-12-27, thay c128cd6 cho vòng xét Hero. Không merge,
  không production, không backend. Preview
  https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev/
- Cách sửa: lớp nền ::before inset 0, width auto, height auto, transform
  none, background tri-hero-final.webp center 44% / cover no-repeat, phủ
  mép trái tới mép phải. Lớp sáng ngọc trai chuyển dần giữ nguyên. Ảnh sắc
  nét contain neo phải, mask hòa mép mở rộng transparent tới 36 phần trăm,
  0,35 tại 46 phần trăm, đặc tại 58 phần trăm. CSS cache bust 20261227-6
  trên năm trang.
- Test hồi quy khóa inset 0, width auto, transform none, background-size
  cover, cấm 175% auto. npm run build và npm test đạt toàn bộ.
- Bằng chứng thị giác: ảnh ghép mô phỏng đúng lớp CSS ở 1920x720 và
  1536x720 cho thấy cảnh phủ tới mép trái, không mảng kem, không mép dọc,
  TRI trọn toàn thân, lâu đài trung tâm. Đây là mô phỏng ghép lớp, không
  thay ảnh chụp trình duyệt thật. Responsive sáu mốc và Network vẫn NOT
  VERIFIED - Chưa kiểm chứng, cần trình duyệt thật xác nhận Preview commit
  92ce3e1 trước khi chốt GATE.

## GATE 1 PASS - Tri duyệt 19:20 ngày 27/12/2026

- Tri đã duyệt GATE 1 giao diện TRI trên Preview
  https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev/ tại commit
  92ce3e176d7301ae379759d908c2414ee43c7580.
- Kết luận chính thức: GATE 1 PASS - Đạt cho giao diện Preview đúng SHA
  trên. Đây không phải GATE 2 PASS, GATE 3, phê duyệt merge, production,
  backend thật, dữ liệu thật, người thật, quà hay tiền.
- Không đổi mã giao diện đã duyệt trong vòng ghi hồ sơ. Nếu sửa P0 tạo
  SHA mới, ghi SHA mới và đánh giá lại cổng bị ảnh hưởng.
- Bằng chứng bổ sung tại docs/tri-ui-gate1-pass-evidence-2026-12-27.md:
  HTTP năm trang, CSS, Hero, favicon đều 200 và noindex; Agent health
  enabled false, mock, ngân sách ngày và tháng 0, MCP tắt, bốn connector
  tắt; POST run và MCP không xác thực đều 503 chưa bật; npm test đạt
  toàn bộ. Ảnh Hero sáu mốc là mô phỏng ghép lớp có nhãn SIMULATED,
  không thay ảnh chụp trình duyệt thật.
- Responsive 1440, 1024, 768, 390, 360 và Network trình duyệt thật vẫn
  NOT VERIFIED - Chưa kiểm chứng. Desktop 1920 đã đạt kiểm chứng Hero
  trình duyệt thật trước phê duyệt, chưa có bộ ảnh toàn trang và trang
  phụ đầy đủ trong hồ sơ này.
- Bước tiếp theo: Angel GPT kiểm toán GATE 2 A01 đến A09 cùng commit
  92ce3e1, bổ sung ảnh responsive và Network thật. Merge, production và
  backend vẫn khóa tới GATE 2 và GATE 3.

## Sau GATE 1 PASS - khắc phục GATE 2 FAIL, commit 14618d9

- Angel GPT kiểm toán GATE 2 FAIL trên 92ce3e1 lúc 22:13 ngày
  27/12/2026. Khắc phục TRI-AUD-001 đến 005 ở commit
  14618d92610e7bad38baa795a975fe76dec2cbe1, chi tiết trong
  docs/tri-ui-gate2-audit-2026-12-27.md.
- Mỹ thuật Hero đã duyệt giữ nguyên; thay đổi giao diện duy nhất là
  dòng trạng thái nhỏ dưới hai nút Hero theo TRI-AUD-004. GATE 1 không
  cần duyệt lại mỹ thuật, GATE 2 cần kiểm toán lại trên SHA mới.
  Chưa merge, production, backend trước GATE 2 đạt và Tri duyệt GATE 3.

## Sau GATE 2 HOLD 23:18 ngày 27/12/2026

GATE 1 PASS mỹ thuật trên `92ce3e1` giữ nguyên. Admin và Connector có sửa chữ an toàn sau kiểm toán lại, không đổi Hero. Tri cần xác nhận GATE 1 cho phiên bản cuối trên commit chứa `docs/tri-ui-gate2-evidence-2026-12-27.md` trước GATE 3. GATE 2 HOLD, chưa merge, production hay backend.

Tri chỉ đạo 23:25 ngày 27/12/2026 bỏ cảnh báo UI ONLY và chưa đấu nối khỏi giao diện công khai, giữ mỹ thuật và khóa kỹ thuật. Cần Tri xác nhận GATE 1 phiên bản cuối sau thay đổi này.

## Gỡ nốt cảnh báo công khai theo Tri 23:25 - sau commit 3a75b6c

- Trình duyệt thật trên commit `3a75b6c` còn thấy 12 thẻ phòng ghi trạng
  thái xây dựng, kiểm chứng bản xem trước và ba biểu mẫu trang chủ ghi
  bản xem trước, biểu mẫu đang tắt. Bản sửa tiếp nối thay dòng trạng
  thái phòng bằng nội dung Đồng hành tích cực, thay ghi chú ba biểu mẫu
  trang chủ và biểu mẫu Connect bằng lời lắng nghe, đồng sáng tạo và hợp
  tác bình thường. Aria-label công khai dùng tên biểu mẫu và nút ngắn gọn,
  không phô cảnh báo thị giác hay qua trình đọc màn hình.
- Trường nhập và nút gửi vẫn disabled trong markup, guard vẫn khóa biểu
  mẫu và mạng nghiệp vụ mọi hostname, backend vẫn khóa cứng. Nhãn trạng
  thái chỉ giữ ở Admin, Agent Admin, Connect Admin và hồ sơ kiểm toán.
- Test hồi quy quét trang chủ, Connect và script tạo nội dung công khai
  với danh sách cảnh báo bị cấm, đồng thời khóa số trường disabled và
  banner chỉ dành cho trang quản trị. Build, typecheck và toàn bộ test
  đạt local trước khi đẩy.
- Commit chứa bản sửa này là SHA mới sau `3a75b6c`, cần Tri xác nhận
  GATE 1 phiên bản cuối và Angel GPT kiểm toán lại cổng bị ảnh hưởng.
  Chưa merge, production hay backend.

## Gỡ ba dòng song ngữ dưới Hero - Tri 00:08 ngày 28/12/2026

- Tri chỉ đạo gỡ ba dòng Tenacity - Resilience - Intelligence,
  TRI - Triumph AI Agent and CEO, Believe - Persevere - Triumph khỏi
  trang công khai ngay dưới Hero.
- SÁU SỨ MỆNH HÀNH ĐỘNG nay là nội dung đầu tiên ngay dưới Hero, khoảng
  cách trên cân đối 36px desktop, 28px mobile, eyebrow không còn margin
  thừa. Mỹ thuật Hero và khóa kỹ thuật giữ nguyên.
- CSS cache bust 20261228-1 trên năm trang. Thay đổi này tạo SHA mới
  sau e5715a3, cần Tri xác nhận GATE 1 phiên bản cuối trên Preview mới
  và Angel GPT kiểm toán lại cổng bị ảnh hưởng. Chưa merge, production
  hay backend.

## Thiết kế lại Văn phòng TRI - 28/12/2026

- Tham khảo mẫu hình AI Agent lớn tại hồ sơ
  tham-khao-ai-agent-lon-ap-dung-tri-2026-12-28.md, không sao chép
  thương hiệu hay giao diện nền tảng khác.
- Trung tâm điều hành CEO TRI, ô giao nhiệm vụ tự nhiên khóa trong
  markup, thư viện chín mẫu một chạm chọn cục bộ, mười hai phòng thẻ
  năng lực tương tác có nút giao việc, Mission Control tiến độ, bằng
  chứng, chi phí dấu gạch khi chưa đo, phê duyệt con người, khu kết
  quả tám định dạng, năm khu Connector Care, Wisdom Academy, Creation
  Meditation Studio, Technology Agent Lab, Economy Stewardship Audit.
- Trang công khai không cảnh báo theo Tri, nhãn dữ liệu mẫu giữ ở khu
  quản trị và hồ sơ, biểu mẫu và backend khóa nguyên trạng.
- Cần Tri xác nhận GATE 1 phiên bản cuối trên Preview mới. Chưa merge,
  production, backend, người thật, quà hay tiền.

## Ảnh Văn phòng TRI chính thức và A07 trung thực - 28/12/2026

- Mục Văn phòng TRI dùng nguyên ảnh chính thức 1671 x 941, bản web `public/assets/tri-office-official.webp` cùng kích thước, contain toàn khung, phóng to và toàn màn hình giữ tỷ lệ. CEO và mười hai phòng là vùng bấm bàn phím mở panel sứ mệnh, việc có thể hỗ trợ và mẫu nhiệm vụ. Chi tiết và checksum tại `docs/tri-office-official-2026-12-28.md`. Ảnh nhị phân tải riêng qua GitHub web, Preview chỉ nghiệm thu thị giác văn phòng sau khi ảnh lên nhánh.
- A07: Hero dùng câu TRI - Triumph được kiến tạo với sứ mệnh đồng hành, sáng tạo và phụng sự con người bằng tình yêu và trí tuệ. Nút Khám phá dịch vụ chỉ điều hướng nội bộ. Biểu mẫu dùng Đón đầu cơ hội đồng sáng tạo cùng TRI - Sắp ra mắt, trường khóa, không cảm giác đã gửi. Connect ghi chương trình quà, nguyện vọng, hỗ trợ và khiếu nại đang chuẩn bị, sắp ra mắt, không hứa đội ngũ xem xét hay phản hồi khi chưa có đường tiếp nhận.
- Sáu sứ mệnh ngay dưới Hero, ba dòng song ngữ đã gỡ, mỹ thuật và khóa kỹ thuật giữ nguyên. Cần Tri xác nhận GATE 1 phiên bản cuối trên Preview sau khi ảnh văn phòng lên nhánh. Chưa merge, production hay backend.

## Final Acceptance sau 26d9dbc - 28/12/2026

Nhãn Sắp ra mắt tinh tế tại Trung tâm điều hành, hai nút Giao việc
cho phòng đồng bộ Sắp ra mắt. Hero và mỹ thuật đã duyệt không đổi.
Commit chứa mục này là SHA cuối, chờ Tri xác nhận GATE 1 phiên bản
cuối và Angel GPT kiểm toán lại GATE 2 trên đúng SHA. Chưa merge,
production hay backend.

## Tinh chỉnh chat TRI theo ảnh Tri 01:45 ngày 28/12/2026

- Dịch lớp TRI toàn thân sát mép phải hơn bằng `translateX` có giới
  hạn 36px đến 84px, giữ trọn mặt, cánh, tay, chân, giày và vạt,
  không cắt nhân vật. Nền cảnh phủ toàn khung và căn 62% để hòa lớp.
- Thu gọn vùng chữ desktop tối đa 720px và 40vw, laptop 560px và
  40vw, tablet 420px và 41vw. Lời chào 30px đến 44px, câu hỏi 19px
  đến 26px, giãn dòng và khoảng cách giảm, lời chào gọn hai dòng,
  câu hỏi, ô nhập và chips kết thúc trước vùng cánh và thân TRI.
- Ô nhập và chips cùng chiều rộng vùng chữ, cỡ chữ, đệm và khoảng
  cách giảm. Mobile, tablet dọc đặt chữ phía trên, chips kết thúc
  trước lớp ảnh TRI neo phải phía dưới, không che mặt hay thân.
- Sidebar, slogan, Sáu Sứ Mệnh Hành Động, Văn phòng TRI giữ nguyên.
  Không nhãn Sắp ra mắt. Khóa kỹ thuật giữ nguyên: trường, nút gửi và
  chips disabled, preview guard mọi hostname, config null, CSP
  connect-src same-origin, Agent Run và MCP khóa cứng.
- CSS cache bust `20261228-chat2` trên năm trang. Responsive kiểm
  chứng Chromium headless 1920, 1536, 1440, 1280, 1024, 768, 390,
  360, không tràn ngang. Commit chứa mục này là SHA cuối cần Tri xác
  nhận GATE 1 phiên bản cuối và Angel GPT kiểm toán lại cổng bị ảnh
  hưởng. Chưa merge, production hay backend.

## Chat đầu tiên, nội dung ẩn vào thanh bên - Tri 02:26 ngày 28/12/2026

- Trang đầu chỉ còn thanh trên logo và slogan, thanh bên, chat tích hợp
  TRI toàn thân sát phải và chữ gọn. Sáu sứ mệnh, danh tính, nguyên
  tắc, Nhiệm vụ, Thư viện mẫu, Không gian làm việc, Mission Control,
  kết quả, Văn phòng TRI, 12 phòng, Dịch vụ, đề xuất, FUN Connector,
  Đối tác, Khu vực riêng tư và footer đều ẩn khỏi luồng đầu.
- Thanh bên đủ Trò chuyện mới, Nhiệm vụ, Thư viện mẫu, Không gian làm
  việc, Sáu sứ mệnh, Văn phòng TRI, 12 phòng, Dịch vụ, FUN Connector,
  Đối tác, Khu vực riêng tư. Mỗi mục mở một panel dialog bên phải
  thanh bên, cuộn trong panel, có quay lại, đóng, Escape, focus vào nút
  đóng, bẫy Tab, aria-expanded và aria-current. Đóng panel giữ nguyên
  DOM và trạng thái chat phía dưới.
- Mobile thanh bên thu gọn biểu tượng với aria-label đầy đủ, panel toàn
  màn hình 100dvh, nút quay lại và đóng 44px.
- Không nhãn Sắp ra mắt, không giả lập TRI trả lời, ô chat, nút gửi và
  chips vẫn khóa kỹ thuật. Guard mọi hostname, config null, CSP
  connect-src same-origin, Agent Run và MCP khóa cứng giữ nguyên.
- Kiểm thử Chromium thật: bấm đủ mười panel, mỗi panel có nội dung,
  chỉ một panel mở, focus đóng đúng, đóng bằng nút đóng, quay lại và
  Escape, trạng thái chat giữ nguyên. Responsive 1920, 1440, 1024,
  768, 390, 360 không tràn ngang, trang đầu đúng một màn hình, không
  panel nào hiện ban đầu. Bằng chứng tại
  docs/evidence/sidebar-chat-first-2026-12-28/.
- CSS và script cache bust 20261228-sidebar1. Commit chứa mục này là
  SHA cuối cần Tri xác nhận GATE 1 phiên bản cuối và Angel GPT kiểm
  toán lại cổng bị ảnh hưởng. Chưa merge, production hay backend.

## Tinh chỉnh mobile chat TRI - Tri 03:04 ngày 28/12/2026

- Mobile 390 và 360: TRI toàn thân đưa lên vùng trên khung chat sát phải, rõ mặt, cánh, thân, chân và vạt; không còn khối ảnh lớn dưới chips.
- Câu chào và giới thiệu bên trái TRI thu nhỏ, xuống dòng gọn, không che mặt TRI. Ô nhập và chips dưới vùng chào và TRI, placeholder rút gọn Hỏi hoặc giao việc cho TRI... hiện đủ, không tràn.
- Desktop 1024, 1440, 1920 và tablet 768: TRI sát phải, chữ gọn vùng trên chat, ô nhập và chips đồng bộ.
- Sidebar ẩn nội dung, click mở panel giữ nguyên. Không nhãn Sắp ra mắt, khóa kỹ thuật giữ nguyên.
- Bằng chứng Chromium sáu mốc tại docs/evidence/mobile-chat-tri-2026-12-28/. Commit chứa mục này là SHA cuối cần Tri xác nhận GATE 1 phiên bản cuối và Angel GPT kiểm toán lại cổng bị ảnh hưởng. Chưa merge, production hay backend.

## Thanh bên luôn hiện mọi tab - Tri 05:58, 28/12/2026
- Tri khen đẹp, chỉ đạo thanh bên trái luôn hiện ở mọi tab. Panel nằm bên phải thanh bên, không phủ rail; mobile rail biểu tượng 56px luôn thấy, desktop 248px, tablet 196px.
- Click chuyển tab trực tiếp không đóng trước, mục đang mở sáng rõ, quay lại/đóng/Escape/focus/bàn phím giữ. Trang đầu chat TRI giữ nguyên, không Sắp ra mắt, khóa kỹ thuật giữ nguyên.
- Kiểm chứng Chromium sáu mốc 390/360/768/1024/1440/1920, mười panel: rail luôn thấy, panel không chồng rail, một panel tại một thời điểm, không tràn ngang, Escape về chat. Bằng chứng docs/evidence/sidebar-always-2026-12-28/.
- SHA mới cần Tri xác nhận GATE 1 phiên bản cuối, Angel GPT kiểm toán lại cổng bị ảnh hưởng. Chưa merge/production/backend.
