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
