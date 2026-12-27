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
- A09 Production, LUMIEL cũ, rollback: PASS WITH CONDITIONS - Đạt có điều kiện.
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
  Tri xác nhận lúc 15:59 ngày 27/12/2026 Tri chủ động xóa lumiel999.
  Không khôi phục project hay tên miền cũ.
- lumiel.fun.rich: DNS fun.rich không còn bản ghi lumiel.fun.rich theo
  kiểm chứng của Tri. tri.fun.rich là CNAME tới tri-fun-rich.pages.dev,
  proxied, TTL tự động. Lịch sử LUMIEL trong repo, tài liệu, dữ liệu và
  bảng ánh xạ được bảo toàn, không xóa.
- Merge main hiện chỉ kích hoạt tri-fun-rich, vẫn khóa tới GATE 3.
  Rollback bằng commit và deployment tri-fun-rich trước thay đổi.

## Rollback

Production tri-fun-rich hiện commit 4761002, deployment 2cc5da4d. Rollback
trước merge: đóng PR nháp, xóa nhánh. Sau GATE 3 nếu merge: quay lui
deployment production trước đó và commit revert. Không khôi phục lumiel999 hay lumiel.fun.rich.

## Cập nhật kiểm chứng Preview 5dd5be8 - 27/12/2026 16:17

- Deployment Preview 0e8a97b0.tri-fun-rich.pages.dev đúng commit
  5dd5be82eca9 nhánh feature/tri-ui-2026-12-27, deploy success.
  Production tri-fun-rich nguyên commit 4761002, không merge.
- A01 nâng bằng chứng: ảnh 10/10 trên Preview trả đúng content-type
  ảnh, 6 JPEG và 4 PNG logo, không HTML dự phòng. Còn P0 og:image
  connect.html trỏ lumiel999.pages.dev đã xóa, phải sửa sang
  tri.fun.rich. A01 vẫn PASS WITH CONDITIONS tới khi sửa og:image.
- A06: trang chính, connect, connect-admin, agent-admin, admin đều
  200, tiêu đề TRI, canonical tri.fun.rich, header x-robots-tag
  noindex trên Preview. Network trình duyệt thật NOT VERIFIED vì
  Chrome headless bị chặn chính sách miền WebGL trong môi trường
  kiểm tra. A06 vẫn PASS WITH CONDITIONS.
- A08: CI LUMIEL CI commit 5dd5be8 completed success. Responsive
  1920/1440/1024/768/390/360 NOT VERIFIED, chưa ảnh desktop/mobile
  trình duyệt thật; kiểm tra tĩnh viewport và media query chỉ là bổ
  trợ. A08 vẫn PASS WITH CONDITIONS.
- P0 còn lại trước GATE 2 PASS: sửa og:image connect.html; nghiệm
  thu responsive sáu mốc và Network bằng trình duyệt thật; giữ merge
  khóa tới GATE 3. Hồ sơ local chờ vòng GATE 2, chưa đẩy thêm.

## Gói GATE 2 A01-A09 trên commit cuối - 27/12/2026

Commit xét cổng af7d27c43bb53c25edfa1989331ee0521f180324, nhánh
feature/tri-ui-2026-12-27, PR nháp 2, Preview
https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev/. Chưa GATE 1
chính thức, chưa GATE 2 PASS, chưa merge, production và backend khóa.
Không dùng commit cũ khóa cổng.

- A01 Nhận diện và ba tài sản: PASS WITH CONDITIONS. Logo tròn, ảnh
  ngang, toàn cảnh và Hero webp trên Preview trả đúng content-type.
  og:image đã sửa sang tri.fun.rich. Chưa nghiệm thu che mặt bằng trình
  duyệt thật sáu mốc.
- A02 Một Agent và 12 phòng: PASS. Một TRI - Triumph điều phối 12 phòng
  TRI, không trưởng phòng, không avatar riêng, AGENT LAB chỉ nghiên cứu.
- A03 Master Plan và V2.3.1: PASS WITH CONDITIONS. Sáu sứ mệnh, tám
  nguyên tắc, ba câu hỏi, sứ mệnh và phụ lục đổi tên đối chiếu; V5.1 và
  V2.3.1 là định hướng, không tự cấp quyền backend hay production.
- A04 Connector và giới hạn: PASS WITH CONDITIONS. Tám chỉ số DEMO,
  tách Acquisition, Service, Official Connector, thực thi DISABLED,
  không người thật, quà, tiền hay gửi tin.
- A05 Code diff và định danh: PASS. PR 92 file, thêm 9183, xóa 452;
  chỉ đổi tên hiển thị và thêm lõi khóa mặc định, không đổi mã phòng,
  member_id, khóa lịch sử, namespace, migration hay cấu trúc dữ liệu.
- A06 Bảo mật, cách ly, Default Deny: PASS WITH CONDITIONS. Preview
  noindex, guard chặn biểu mẫu, cấu hình Supabase null ngoài origin cũ,
  Agent health enabled false, mock, ngân sách 0, run và MCP 503. Quét mã
  không thấy analytics, email, tin, thông báo hay tác vụ nền tự kích
  hoạt trên Preview. Network trình duyệt thật NOT VERIFIED.
- A07 Quản trị, dữ liệu mẫu, trung thực: PASS. DEMO, NOT CONNECTED,
  UI ONLY, DISABLED, READ ONLY song ngữ; Admin và Agent Admin mẫu, chỉ
  số chưa đấu nối không giả số thật.
- A08 Build, test, responsive, accessibility, metadata: PASS WITH
  CONDITIONS. Build, typecheck, test local và CI commit cuối đạt;
  metadata, favicon, og, canonical kiểm chứng HTTP. Responsive
  1920/1440/1024/768/390/360 từng mốc NOT VERIFIED trình duyệt thật,
  chưa ảnh desktop/mobile mới do Chrome headless bị chặn chính sách
  miền WebGL.
- A09 Production, LUMIEL cũ, rollback: PASS WITH CONDITIONS. Production
  tri.fun.rich nguyên bản cũ main 4761002, lumiel999 đã bị Tri xóa và
  không khôi phục, merge khóa tới GATE 3, rollback đóng PR và xóa nhánh
  trước merge hoặc deployment trước đó và revert sau GATE 3.

P0 còn lại trước GATE 2 PASS: nghiệm thu responsive sáu mốc và Network
bằng trình duyệt thật, gồm nav, Hero, nhân vật, chữ, nút, sáu sứ mệnh,
12 phòng, biểu mẫu, Admin, Agent Admin không tràn và không che mặt.

## Cập nhật A01-A09 sau sửa chân TRI và rà soát toàn website - 27/12/2026

Commit nội dung Hero 52af5b9, hồ sơ chốt trên commit cuối cùng của nhánh
feature/tri-ui-2026-12-27 ghi trong báo cáo bàn giao. GATE 2 chưa PASS,
chưa merge, production và backend khóa.

- A01 Nhận diện và ba tài sản: PASS WITH CONDITIONS. Hero contain neo
  phải, toàn thân trọn mặt, cánh, chân, giày, vạt ở hình học 1920x985,
  nền ngọc trai mờ không kéo giãn. Chưa nghiệm thu trình duyệt thật.
- A02 Một Agent và 12 phòng: PASS. Một TRI - Triumph điều phối 12 phòng.
- A03 Master Plan và V2.3.1: PASS WITH CONDITIONS. Sáu sứ mệnh, tám
  nguyên tắc, ba câu hỏi có mặt trang chủ, định hướng không cấp quyền.
- A04 Connector và giới hạn: PASS WITH CONDITIONS. Tám chỉ số, hàng đợi
  mẫu có nhãn, thực thi DISABLED, script mẫu ngoài file đúng CSP.
- A05 Code diff và định danh: PASS. Không đổi mã phòng, member_id, khóa
  lịch sử, namespace, migration hay cấu trúc dữ liệu.
- A06 Bảo mật, cách ly, Default Deny: PASS WITH CONDITIONS. Không liên
  kết chết, không script inline bị CSP chặn, cấu hình Supabase null ngoài
  origin cũ, Network trình duyệt thật NOT VERIFIED.
- A07 Quản trị, dữ liệu mẫu, trung thực: PASS. Admin và Agent Admin mẫu
  có nhãn, nút mẫu có handler mẫu thật, không nút giả.
- A08 Build, test, responsive, accessibility, metadata: PASS WITH
  CONDITIONS. Build và test đạt, metadata, favicon, og trang công khai,
  canonical đủ. Responsive sáu mốc NOT VERIFIED trình duyệt thật.
- A09 Production, LUMIEL cũ, rollback: PASS WITH CONDITIONS. Production
  nguyên trạng, rollback đóng PR và xóa nhánh trước merge, deployment
  trước đó và revert sau GATE 3.

P0 còn lại trước GATE 2 PASS: nghiệm thu responsive sáu mốc và Network
bằng trình duyệt thật trên commit cuối.

## Cập nhật sau GATE 1 PASS - commit 92ce3e1, 27/12/2026 19:20

- Tri duyệt GATE 1 lúc 19:20 ngày 27/12/2026 trên commit
  92ce3e176d7301ae379759d908c2414ee43c7580 và Preview
  https://feature-tri-ui-2026-12-27.tri-fun-rich.pages.dev/.
  GATE 1 PASS chỉ cho giao diện Preview. GATE 2 chưa PASS, GATE 3 chưa
  phê duyệt, chưa merge, production, backend, dữ liệu thật, người thật,
  quà hay tiền.
- A01 PASS WITH CONDITIONS: Hero desktop 1920 trình duyệt thật đạt cảnh
  phủ hết mép trái, không mảng kem hay mép dọc, TRI trọn toàn thân, lâu
  đài và motto một dòng. Ảnh mô phỏng sáu mốc tại docs/evidence có nhãn
  SIMULATED; mobile mô phỏng gợi ý mép trên khung ảnh sắc nét có thể hiện
  đường ngang, cần trình duyệt thật xác nhận P0 hay P1.
- A02 PASS: một TRI - Triumph, mười hai phòng TRI.
- A03 PASS WITH CONDITIONS: Master Plan V5.1 và V2.3.1 đối chiếu, định
  hướng không cấp quyền thực thi.
- A04 PASS WITH CONDITIONS: Connector mẫu, tám chỉ số, DISABLED, không
  người thật, quà, tiền hay gửi tin.
- A05 PASS: không đổi mã phòng, member_id, khóa lịch sử, namespace,
  migration hay cấu trúc dữ liệu trong vòng giao diện.
- A06 PASS WITH CONDITIONS: HTTP Preview năm trang 200 noindex; health
  enabled false, mock, ngân sách 0, MCP và bốn connector tắt; POST run
  và MCP không xác thực 503; cấu hình Supabase null trên Preview; guard
  chặn biểu mẫu. Network trình duyệt thật NOT VERIFIED.
- A07 PASS: DEMO, NOT CONNECTED, UI ONLY, DISABLED, READ ONLY trung
  thực, không số thật giả.
- A08 PASS WITH CONDITIONS: npm test sau GATE 1 đạt toàn bộ. Responsive
  1440, 1024, 768, 390, 360 NOT VERIFIED trình duyệt thật; 1920 mới đạt
  Hero và chưa có bộ ảnh toàn trang, trang phụ đầy đủ.
- A09 PASS WITH CONDITIONS: production nguyên trạng, lumiel999 không
  khôi phục, rollback đóng PR và xóa nhánh trước merge, deployment trước
  đó và revert sau GATE 3.
- P0 còn lại trước GATE 2 PASS: Angel GPT kết luận độc lập A01 đến A09
  cùng SHA; ảnh responsive trình duyệt thật sáu mốc; Network trình duyệt
  thật; xác nhận mép Hero mobile. Mã thay đổi sau duyệt phải ghi SHA mới
  và đánh giá lại cổng bị ảnh hưởng.

## Khắc phục kiểm toán Angel GPT 22:13 - commit 14618d9, 27/12/2026

Angel GPT kết luận GATE 2 FAIL trên commit 92ce3e1. Bản khắc phục commit
14618d92610e7bad38baa795a975fe76dec2cbe1 trên nhánh
feature/tri-ui-2026-12-27, PR nháp 2, chưa merge, production và backend
vẫn khóa. Mỹ thuật Hero GATE 1 giữ nguyên, chỉ thêm dòng trạng thái nhỏ
dưới hai nút Hero theo TRI-AUD-004.

- TRI-AUD-001 P0: preview-guard.js bỏ ngoại lệ hostname production,
  chạy mọi hostname, khóa biểu mẫu, nút gửi, fetch /api và cross-origin,
  sendBeacon. Test giả lập vm trên tri.fun.rich, Preview pages.dev,
  lumiel999.pages.dev và localhost đều khóa, static GET cùng origin qua.
- TRI-AUD-002 P0: functions health, run, mcp khóa cứng trong mã, không
  import src/agent hay bất kỳ module nào. Run và MCP luôn 503
  NOT_CONNECTED kể cả AGENT_API_ENABLED, LUMIEL_MCP_ENABLED bật và khóa
  đúng, có test. Health chỉ báo UI_ONLY, enabled false, ngân sách 0.
  Mã nghiên cứu src/agent bảo toàn nguyên vẹn, không migration.
- TRI-AUD-003 P0: config.js LUMIEL_CONFIG null mọi hostname, không còn
  giá trị backend trong public. _headers CSP connect-src chỉ còn self,
  bỏ HTTPS và WebSocket backend lịch sử. Lịch sử Git giữ nguyên, không
  đổi khóa, RLS hay database.
- TRI-AUD-004 P1: cạnh nút Gửi nhiệm vụ có dòng "Giao diện trải nghiệm
  - Chức năng gửi nhiệm vụ chưa đấu nối", CSS v20261227-7 năm trang.
- TRI-AUD-005 P0: bằng chứng mạnh nhất khả thi trong môi trường không
  trình duyệt headless: hình học motto sáu mốc 1920, 1440, 1024, 768,
  390, 360 đều một dòng và vừa cột chữ; tương phản tính toán 4,91 đến
  14,01; focus-visible, alt đủ 10/10 ảnh, viewport meta, vùng chạm nút
  Hero 52 đến 54px; quét tài nguyên năm trang chỉ same-origin, liên kết
  ngoài chỉ là anchor và canonical; guard chặn mạng nghiệp vụ lúc chạy;
  CSP connect-src self. Ảnh mô phỏng sáu mốc có nhãn SIMULATED. Ảnh chụp
  và Network trình duyệt thật sáu mốc vẫn NOT VERIFIED, cần trình duyệt
  thật của Tri hoặc Angel GPT xác nhận trước GATE 2 PASS.
- Riêng tư và rollback: trang riêng tư noindex, nofollow, Cache-Control
  no-store cho admin, guard khóa mọi hostname. Dừng phát hành thì đóng
  PR nhưng giữ nhánh, không xóa nhánh; tag lưu trữ chỉ sau phê duyệt.
  Rollback production bằng deployment và commit trước GATE 3.
- A04: ba ghi nhận Acquisition Attribution, Service Relationship,
  Official Connector tách riêng trong connect-admin, quà không tạo
  Official Connector. A07: giá trị thật chưa đo hiển thị dấu gạch ngang
  và "Chưa có nguồn dữ liệu", số DEMO có nhãn, ngân sách cấu hình 0
  phân biệt chi tiêu chưa đo.
- Build, typecheck, toàn bộ test đạt local. GATE 1 mỹ thuật không đổi
  ngoài dòng trạng thái TRI-AUD-004; cổng bị ảnh hưởng là GATE 2 A06,
  A07, A08, A09 cần Angel GPT kiểm toán lại trên commit 14618d9.
  GATE 3, merge, production, backend vẫn khóa.
- Commit tiếp nối 1a1864ed4b84e0edc5fc19aa7dad11df5be5b4e2: vô hiệu
  cấu hình backend tại nguồn src/browser/config.ts vì build sinh lại
  public/assets/config.js, kèm hồ sơ GATE. Đây là đầu nhánh cuối cho
  Angel GPT kiểm toán lại. CI Build and test và Cloudflare Pages đều
  success trên commit này. Preview đã phục vụ config null, health
  UI_ONLY, CSP connect-src self, run và MCP 503 NOT_CONNECTED.

## Kiểm toán lại Angel GPT 23:18 và bằng chứng tiếp nối

Angel GPT kiểm toán lại commit `1a1864ed4b84e0edc5fc19aa7dad11df5be5b4e2`: TRI-AUD-001 đến 004 PASS, TRI-AUD-005 NOT VERIFIED; A02 PASS; A04, A05, A07, A09 PASS WITH CONDITIONS; A01, A03, A06, A08 NOT VERIFIED; không còn FAIL. GATE 2 HOLD, GATE 3 chưa duyệt, merge, production và backend khóa.

Bằng chứng tiếp nối, sửa chữ Admin và Connector, nguồn Master Plan V5.1 và V2.3.1, tài sản, accessibility, metadata và rollback artifact ghi tại `docs/tri-ui-gate2-evidence-2026-12-27.md`. Commit chứa bằng chứng này là SHA mới cần kiểm toán lại. Tri cần xác nhận GATE 1 phiên bản cuối sau sửa chữ. Không merge, production hay backend trước GATE 2 đạt và Tri duyệt GATE 3.

## Gỡ nốt cảnh báo công khai theo Tri 23:25 - sau commit 3a75b6c

- Phát hiện trình duyệt thật: 12 thẻ phòng và ba biểu mẫu trang chủ còn
  cảnh báo bản xem trước, chưa vận hành và biểu mẫu đang tắt. Đã thay
  bằng nội dung Đồng hành cho phòng và lời tích cực cho biểu mẫu trang
  chủ, Connect. Aria-label công khai rút gọn theo tên biểu mẫu và nút.
- Hàng rào kỹ thuật không đổi: trường và nút disabled, preview guard
  khóa biểu mẫu, fetch API, cross-origin và sendBeacon mọi hostname;
  Agent Run, MCP khóa cứng; config null; CSP connect-src same-origin.
  Cảnh báo trạng thái chỉ còn ở Admin, Agent Admin, Connect Admin và hồ
  sơ. Guard chỉ ghi cảnh báo biểu mẫu khóa trên trang quản trị.
- Test hồi quy mới quét index, connect, app.js và sample-actions.js với
  UI ONLY, DEMO, NOT CONNECTED, DISABLED, READ ONLY, chưa đấu nối, bản
  xem trước, chưa vận hành, biểu mẫu đang tắt và các cụm tương tự.
  Build, typecheck, toàn bộ test đạt local.
- SHA chứa bản sửa này thay `3a75b6c` cho vòng kiểm toán lại A06, A07,
  A08 và xác nhận GATE 1 cuối. GATE 2 chưa PASS, GATE 3 chưa duyệt,
  merge, production và backend vẫn khóa.

## Gỡ ba dòng song ngữ dưới Hero - Tri 00:08 ngày 28/12/2026

- Gỡ ba dòng song ngữ Tenacity, TRI - Triumph AI Agent and CEO,
  Believe khỏi dải ngay dưới Hero trang chủ; Sáu Sứ Mệnh Hành Động
  lên ngay dưới Hero với khoảng cách cân đối.
- Không đổi khóa kỹ thuật: biểu mẫu disabled, preview guard mọi
  hostname, Agent Run và MCP khóa cứng, config null, CSP connect-src
  same-origin giữ nguyên. Test hồi quy khóa ba dòng vắng mặt trong
  mission-strip và CSS không còn bilingual-intro.
- SHA chứa bản sửa này thay e5715a3 cho vòng kiểm toán lại A01, A03,
  A08 và xác nhận GATE 1 cuối. GATE 2 chưa PASS, GATE 3 chưa duyệt,
  merge, production và backend vẫn khóa.

## Thiết kế lại Văn phòng TRI - 28/12/2026

- Áp dụng mẫu hình sản phẩm AI Agent lớn: đầu vào tự nhiên, mẫu một
  chạm, Mission Control minh bạch, sản phẩm hoàn chỉnh, niềm tin qua
  bằng chứng, phê duyệt, quay lui. Giữ danh tính TRI, không sao chép
  thương hiệu.
- Tương tác mới chỉ chọn mẫu cục bộ, không mạng, không gửi dữ liệu.
  Ô nhiệm vụ và nút giọng nói, ảnh, tệp, liên kết disabled trong
  markup. Tiến độ và chi phí chưa đo hiển thị dấu gạch ngang.
- SHA chứa bản sửa này cần kiểm toán lại A01, A03, A06, A07, A08 và
  xác nhận GATE 1 cuối. GATE 2 chưa PASS, GATE 3 chưa duyệt, merge,
  production và backend vẫn khóa.

## A07 FAIL trên e5715a3 và khắc phục 28/12/2026

Angel GPT kiểm toán e5715a3 kết luận A07 FAIL trung thực, GATE 2 HOLD. Bản khắc phục dung hòa mỹ thuật Tri và không cảnh báo kỹ thuật công khai: Hero đổi câu sứ mệnh được kiến tạo, nút Gửi nhiệm vụ đổi Khám phá dịch vụ điều hướng nội bộ, biểu mẫu Đón đầu cơ hội đồng sáng tạo cùng TRI - Sắp ra mắt với trường khóa và không thông điệp đã gửi, ghi nhận hay phản hồi. Connect ghi quà, nguyện vọng, hỗ trợ và khiếu nại đang chuẩn bị, sắp ra mắt; quy trình xem xét, trao quà và phản hồi chỉ diễn đạt ở tương lai khi chương trình và kênh tiếp nhận mở.

Ảnh Văn phòng TRI chính thức nguyên toàn cảnh được đưa vào mục Văn phòng, CEO và mười hai phòng bấm được bằng bàn phím, panel sứ mệnh, việc có thể hỗ trợ và mẫu nhiệm vụ. Sáu sứ mệnh ngay dưới Hero, ba dòng song ngữ đã gỡ. Khóa kỹ thuật giữ nguyên. Commit chứa bản khắc phục là SHA mới cần Angel GPT kiểm toán lại A01, A03, A06, A07, A08 và Tri xác nhận GATE 1 cuối. GATE 2 HOLD, GATE 3 chưa duyệt, merge, production, backend khóa.

## Final Acceptance sau 26d9dbc - 28/12/2026

- Không thiết kế mới, không đổi Hero, mỹ thuật hay khóa kỹ thuật.
  Bổ sung nhãn Sắp ra mắt tinh tế tại Trung tâm điều hành và đồng bộ
  hai nút Giao việc cho phòng - Sắp ra mắt trong panel phòng và thẻ
  mười hai phòng, sửa tại nguồn src/browser/app.ts để build giữ nhãn.
- Build, typecheck và toàn bộ test đạt local, gồm hồi quy nhãn mới.
  Commit chứa mục này là SHA cuối Final Acceptance, cần Angel GPT
  kiểm toán lại trên đúng SHA và Tri xác nhận GATE 1 phiên bản cuối.
- ZIP bằng chứng mới gắn SHA cuối: responsive sáu mốc ảnh và JSON,
  Network, HTTP headers, CSP, Health, Run, MCP, accessibility,
  ảnh văn phòng checksum, render, hotspot CEO và mười hai phòng,
  rollback artifact. Manifest bằng chứng thuộc SHA cuối.
- V2.3.1 nguyên văn là file riêng Tri gửi Angel GPT, không đưa vào
  repo công khai.
- GATE 2 chưa PASS, GATE 3 chưa duyệt, merge, production và backend
  vẫn khóa.

## TRI UI UPDATE CHAT AREA INTEGRATED WITH TRI - Tri chốt 01:09 ngày 28/12/2026

- Triển khai HTML CSS thật theo mockup
  tri-chat-area-integrated-mockup-2026-12-28.png, không dùng nguyên
  ảnh mockup làm website. Đầu trang logo tròn nhỏ TRI, slogan duy
  nhất TENACITY RESILIENCE INTELLIGENCE và KIÊN TRÌ BỀN BỈ TRÍ TUỆ.
- Sidebar ngọc trai mềm mười mục điều hướng thật. Chat cực rộng trung
  tâm trái hòa nền ảnh TRI, không box border cứng, widget tách hay
  đường ngăn dọc. TRI toàn thân sát mép phải trọn mặt cánh chân vạt,
  lâu đài hồ thác mây. Lời chào, ô nhập rộng, nút gửi vàng, sáu chips,
  nhãn Sắp ra mắt tinh tế gần chips, trường và nút khóa, không cảnh
  báo kỹ thuật hay cảm giác đã gửi.
- Sáu sứ mệnh, Văn phòng chính thức, mười hai phòng, Mission Library,
  Mission Control, kết quả, dịch vụ, Connector, đối tác giữ nguyên
  phía dưới. Responsive sidebar thu gọn biểu tượng mobile, chat trọng
  tâm, TRI không che chữ, focus, tương phản, reduced motion.
- Khóa UI ONLY giữ nguyên: guard mọi hostname, config null, CSP
  connect-src same-origin, Agent Run và MCP khóa cứng. Build,
  typecheck, toàn bộ test đạt local. Commit chứa mục này là SHA cuối
  cần kiểm toán lại và Tri xác nhận GATE 1 phiên bản cuối. Chưa merge,
  production hay backend.

## Tri gỡ Sắp ra mắt, gắn bộ não ngay sau giao diện - 01:23 ngày 28/12/2026

Tri quyết định không cần nhãn Sắp ra mắt vì xong giao diện gắn bộ
não ngay. Đã gỡ toàn bộ Sắp ra mắt trang công khai Hero, chat, biểu
mẫu, Connect, Command Center, nút phòng và script công khai, không
cảnh báo kỹ thuật thay thế. Nút biểu mẫu mang nhãn hành động thật,
trường và nút vẫn khóa kỹ thuật tới khi bộ não bật. Không giả lập
TRI trả lời khi backend chưa bật. Kế hoạch đấu nối bộ não tốc độ
cao tại docs/tri-ke-hoach-dau-noi-bo-nao-2026-12-28.md, một phương
án tối ưu, Tri quyết nhà cung cấp, khóa, ngân sách trước bật thật.
Chưa khóa, chi tiền, Run, MCP hay dữ liệu thật. Build, typecheck,
toàn bộ test đạt local. Commit chứa mục này là SHA cuối cần kiểm
toán lại và Tri xác nhận GATE 1 phiên bản cuối. Chưa merge,
production hay backend.

## Tinh chỉnh chat TRI theo ảnh Tri 01:45 ngày 28/12/2026

- TRI toàn thân dịch sát mép phải có giới hạn, trọn mặt, cánh, tay,
  chân, giày, vạt. Vùng lời chào, câu hỏi, ô nhập, chips thu gọn
  theo desktop, laptop, tablet, mobile, tránh chồng mặt, thân, cánh.
- Sidebar, slogan, sáu sứ mệnh, Văn phòng giữ nguyên, không Sắp ra
  mắt, khóa kỹ thuật không đổi. CSS cache bust `20261228-chat2`.
- Build, typecheck, toàn bộ test và responsive Chromium headless
  1920, 1536, 1440, 1280, 1024, 768, 390, 360 không tràn ngang.
  Commit chứa mục này là SHA cuối cần kiểm toán lại A01, A03, A06,
  A07, A08 và Tri xác nhận GATE 1 phiên bản cuối. GATE 2 chưa PASS,
  GATE 3 chưa duyệt, merge, production và backend vẫn khóa.

## Chat đầu tiên, nội dung ẩn vào thanh bên - 28/12/2026

- Toàn bộ nội dung ngoài chat chuyển vào mười panel ẩn trong markup,
  mở bằng thanh bên, không cuộn dài trang đầu và không rời trang.
  Panel là dialog aria-modal, Escape, quay lại, đóng, focus và Tab
  trap hoạt động, trạng thái chat giữ nguyên.
- Khu vực riêng tư là panel nội dung thật dẫn Hội đồng Ánh Sáng, Agent
  Admin, Connector Admin và TRI CONNECT trong thẻ mới, không mất chat.
- Khóa kỹ thuật không đổi: chat và biểu mẫu disabled, không giả lập
  trả lời, guard mọi hostname, config null, CSP same-origin, Agent Run
  và MCP khóa cứng. Không backend, dữ liệu thật, người thật, quà, tiền.
- Bằng chứng Chromium bấm mười panel và responsive sáu mốc tại
  docs/evidence/sidebar-chat-first-2026-12-28/results.json cùng ảnh.
  Commit chứa mục này cần kiểm toán lại A01, A03, A06, A07, A08 trên
  đúng SHA cuối. GATE 2 chưa PASS, GATE 3 chưa duyệt, merge,
  production và backend vẫn khóa.

## Tinh chỉnh mobile chat TRI - Tri 03:04 ngày 28/12/2026

- TRI toàn thân vùng trên sát phải ở mobile, lời chào nhỏ gọn bên trái, ô nhập và chips dưới cả hai, placeholder hiện đủ, không khối ảnh lớn dưới chips.
- Responsive Chromium 390, 360, 768, 1024, 1440, 1920 không tràn ngang, panel sidebar mở và Escape đóng đúng, không yêu cầu ngoài origin trong kiểm chứng local.
- Sidebar ẩn nội dung click mở giữ nguyên, không Sắp ra mắt, ô nhập, nút gửi và chips khóa kỹ thuật, guard và khóa backend giữ nguyên.
- Bằng chứng tại docs/evidence/mobile-chat-tri-2026-12-28/. Commit chứa mục này cần kiểm toán lại cổng bị ảnh hưởng. Chưa merge, production hay backend.

## Thanh bên luôn hiện mọi tab - Tri 05:58, 28/12/2026
- Panel dùng --tri-rail theo breakpoint, nằm phải thanh bên mọi tab, aria-modal false, vòng Tab gồm thanh bên và panel để chuyển tab bằng bàn phím. Active/expanded/current rõ.
- Bằng chứng sáu mốc và mười panel tại docs/evidence/sidebar-always-2026-12-28/results.json. GATE 2 HOLD tới kiểm toán lại SHA cuối.
