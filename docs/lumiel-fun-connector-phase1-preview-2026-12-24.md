# LUMIEL FUN Connector - Phase 1 Preview cách ly

Ngày: 24/12/2026, cập nhật phản biện Angel GPT 25/12/2026
Trạng thái: GATE 1 chờ Tri phê duyệt lại đẩy nhánh và duyệt Preview. GATE 2 chưa PASS. Chưa merge, chưa deploy production,
chưa migration production, chưa tiếp cận người thật, chưa trao quà thật.
Đặc tả nguồn: lumiel-fun-connector-agent-spec-v1-2026-12-24.md (bản lưu ở
workspace điều phối; nội dung chính được tóm trong tài liệu này).

## Đã xây trong Preview

Tiêu đề và nhiệm vụ cốt lõi: ĐẠI SỨ ĐƯỢC GIAO NHIỆM VỤ ĐẶC BIỆT - Tìm kiếm
người phù hợp, tặng quà. LUMIEL CONNECT mang vai trò Đại sứ được giao nhiệm
vụ đặc biệt của FUN, nhiệm vụ cốt lõi là tìm kiếm người phù hợp và tặng quà
năm mới 100.000 đến 1.000.000 VNĐ theo quy trình minh bạch, có phê duyệt.
Trang công khai hiển thị tiêu đề này trang trọng, tích cực. Admin Preview có
mục tiêu chí tìm kiếm và phù hợp: khó khăn cần sẻ chia; ham học hỏi, phát
triển bản thân; yêu công nghệ, AI; mong hạnh phúc, thịnh vượng; thiện chí
học tập, kết nối. Nguồn tiếp cận chỉ gồm người công khai quan tâm, được giới
thiệu có đồng ý hoặc đã đồng ý nhận thông tin. Không suy đoán riêng tư, đức
tin hay tài chính, không spam, không mua dữ liệu, không cào dữ liệu cá nhân.
Chấm phù hợp chỉ hỗ trợ sắp xếp hàng đợi, con người xét duyệt, không tự loại
trừ phân biệt quốc gia, tôn giáo hay hoàn cảnh. Preview dữ liệu mẫu, chưa
tìm hay tặng người thật cho tới GATE 3 khi Tri chốt pilot, ngân sách, nguồn
quỹ, người duyệt và phương thức chuyển.

- `public/connect.html` - Trang công khai LUMIEL CONNECT: giới thiệu LUMIEL,
  FUN Ecosystem, Fun.Rich, học Urantia tại urantia.fun.rich, thiền tự nguyện,
  LoveHub, lộ trình người mới 6 bước, nút tự đăng ký Fun.Rich và chương trình
  QUÀ TẶNG NĂM MỚI TỪ CỘNG ĐỒNG FUN - FATHER UNIVERSE NETWORK: mức quà
  100.000 đến 1.000.000 VNĐ tùy hoàn cảnh, nhu cầu, điều kiện và ngân sách
  cộng đồng FUN, có thể xét nhiều lần theo chương trình hoặc đợt được duyệt,
  không hứa chắc mọi người đều nhận hay mức cụ thể, tự nguyện, không đóng
  tiền, không mua hàng, không nghĩa vụ tài chính. Quyền từ chối, riêng tư,
  hỗ trợ và khiếu nại. Không đăng ký thay, không nhận mật khẩu, mã xác thực
  hay khóa ví. Biểu mẫu nguyện vọng mẫu trên trang không gửi, không lưu,
  không ghi production.
- `public/connect-admin.html` - Khu quản trị Preview cách ly, banner MẪU rõ
  ràng, noindex: 8 chỉ số Total Invited, Total Registered, Total Connections,
  Total Gifts, Total Gift Value, Active Connections, Learning Participation,
  Community Growth đúng định nghĩa đặc tả, Total Gift Value bằng VNĐ từ quà
  quà đã Settled và đối soát, chỉ số quản trị bổ sung, sáu State Machines độc
  lập Outreach, Consent, Identity, Gift, Payment, Connection. Retained
  7D/30D là đo lường, Gift Delivered chỉ khi Payment Settled, có bằng chứng
  và đối soát hoàn tất. Chiến dịch mẫu, liên kết mời và QR mẫu
  (example.com, không quét đăng ký thật), hàng đợi duyệt lời mời, xác minh và
  quà với mức đề xuất VNĐ, lý do và nhu cầu. Ngân sách mẫu minh họa
  6.000.000 VNĐ, đã dùng 2.700.000, đang giữ chỗ 1.700.000, còn lại
  1.600.000, ghi rõ chưa phải ngân sách đã cấp. Nhật ký kiểm toán mẫu,
  suppression list mẫu, báo cáo mẫu.
- `public/assets/connector.css` - CSS riêng, dùng biến màu hiện có, responsive.
- `public/index.html` - Thêm một liên kết điều hướng Kết nối tới /connect.html.
- `database/review/connector-phase1-draft.sql` - Migration nháp chỉ để review:
  connector_campaigns, connector_invites, connector_connections,
  connector_gift_grants, connector_events, connector_daily_metrics,
  connector_suppression_list. RLS bật, thu hồi quyền public, anon,
  authenticated, chỉ service_role phía máy chủ. Quà ràng buộc 100.000 đến
  1.000.000 VNĐ, đề xuất giữ chỗ ngân sách khi chờ duyệt, một người một
  Connection, nhận nhiều lần chỉ theo chương trình hoặc đợt khác được duyệt
  với khóa duy nhất theo Connection và đợt, mã mời và định danh
  suppression lưu dạng băm, sự kiện có idempotency_key chống trùng.
- `tests/connector.mts` - Kiểm thử nội dung, cách ly và lược đồ nháp, đã nối
  vào `npm test`.

## Cách ly và an toàn

- Hai trang connector không nạp config.js, api.js, không gọi fetch, không có
  biểu mẫu gửi dữ liệu. Dữ liệu quản trị là HTML tĩnh ghi rõ MẪU.
- Backend Supabase production chỉ bật trên origin lumiel999.pages.dev theo
  config hiện có; Preview deployment có origin khác nên cách ly. Riêng trang
  connector không dùng backend ở mọi origin trong Phase 1.
- Connector Attribution - Ghi nhận nguồn kết nối của LUMIEL tách riêng với
  Official Connector - Connector chính thức trên FUN Profile theo Round 26.
  Quà chào mừng không tự tạo Official Connector.
- Chống spam và gian lận: chỉ người đã quan tâm hoặc đồng ý, người duyệt
  pilot, một người một Connection, nhận nhiều lần chỉ theo chương trình hoặc
  đợt được duyệt và ghi lịch sử, trần mỗi người 100.000 đến 1.000.000 VNĐ
  mỗi đợt, trần tổng chương trình, đề xuất giữ chỗ ngân sách, chống trùng,
  từ chối liên lạc vào suppression list, kênh khiếu nại.
- Phân quyền vận hành quà: LUMIEL tìm người phù hợp tiêu chí, giới thiệu
  không áp lực, hướng dẫn tạo tài khoản Fun.Rich, xác minh sơ bộ tài khoản và
  thông tin nhận quà, đề xuất mức quà trong ngân sách được cấp và ghi nhận
  người nhận, số tiền VNĐ, ngày giờ, phương thức, mã giao dịch, người duyệt,
  bằng chứng, trạng thái đối soát. Con người phê duyệt ngân sách, từng món
  quà trong pilot và chuyển tiền. LUMIEL không tự chuyển tiền khi chưa phê
  duyệt, không vượt ngân sách hay quyền hạn, không dùng ví cá nhân hoặc tài
  khoản không được chỉ định. Dashboard chỉ cập nhật Connections theo Consent và Identity hợp lệ, Total Gifts
  và Total Gift Value từ Payment Settled đã đối soát, không tính đề
  xuất chưa duyệt hay chưa chuyển.
- LUMIEL CONNECT chủ trì, phối hợp ONBOARDING, LOVE, WISDOM, ACADEMY, ECONOMY,
  STEWARDSHIP trong cùng một danh tính LUMIEL. Không tạo Agent mới, AGENT LAB
  không tạo hay mô phỏng Agent trong phạm vi này.

## Kiểm chứng

- `npm run build` đạt. `npm test` đạt toàn bộ: security, council,
  customer-requests, solo-office, connector.
- Phục vụ tĩnh local: /connect.html và /connect-admin.html đều trả 200.
- Ảnh chụp desktop và mobile: chưa chụp được trong môi trường này vì thiếu
  trình duyệt headless và Playwright. Ghi rõ là chưa kiểm chứng hình ảnh,
  không đánh dấu đạt. Tri xem trực tiếp trên Preview bằng máy tính và điện
  thoại tại GATE 1.

## NOT IN SCOPE - Ngoài phạm vi Phase 1

- Tiếp cận, gửi tin hoặc mời người thật. Đăng ký thay, tài khoản giả.
- Trao quà thật, chuyển tiền, ví, nguồn quỹ thật.
- Ghi dữ liệu production, áp migration, mở quyền bảng cho anon hay
  authenticated.
- Tích hợp API hoặc webhook Fun.Rich, xác minh tài khoản thật, đối soát giao
  dịch thật.
- Tạo Agent mới, mô phỏng đa Agent, AI Company Builder.
- Merge vào main, deploy production, gắn domain mới.

## Còn thiếu trước pilot thật

- GATE 1: Tri duyệt Preview này.
- GATE 2: Angel Muse và Angel GPT thống nhất tác động backend, chính sách RLS
  cho quản trị viên, quy tắc Connector Attribution so với Official Connector.
- GATE 3: Tri phê duyệt phạm vi pilot, ngân sách, nguồn quỹ và người duyệt.
- Tích hợp Fun.Rich: identity, Connector attribution, API hoặc webhook có
  xác thực cho đăng ký, xác minh, Connection, quà, học tập, mỗi sự kiện có mã
  chống trùng và chữ ký.
- Ví và thanh toán, luồng phê duyệt, cơ chế trao quà qua kênh FUN chính thức,
  đối soát và bằng chứng giao dịch.

## Đề xuất pilot cũ chờ Tri quyết - đã được thay bằng Pilot 001 ở phần cập nhật cuối tài liệu

Chương trình Quà tặng Năm Mới thay mức quà dưới 5 USD trong đặc tả cũ. Đề
xuất pilot cũ 1 USD mỗi người, trần 20 USD không còn khớp mức tối thiểu
100.000 VNĐ nên không dùng nữa. Chưa tự chốt ngân sách. Trước GATE 3, Tri
cần chốt lại:

- Số người đã quan tâm và đồng ý nhận thông tin trong pilot.
- Mức quà mỗi người trong khoảng 100.000 đến 1.000.000 VNĐ và tổng trần
  ngân sách VNĐ được cấp, gồm hay chưa gồm phí.
- Nguồn quỹ, ví hoặc tài khoản được chỉ định, phương thức chuyển tiền.
- Người có thẩm quyền duyệt thủ công từng lời mời và từng món quà, người
  chuyển tiền, cách xác minh thủ công.
- Báo cáo sau 7 ngày và 30 ngày: đăng ký, Connection, học tập, duy trì,
  khiếu nại, từ chối, trùng lặp bị chặn và chi phí.

## Rollback

- Trước merge: đóng PR nháp và xóa nhánh Preview, production không đổi.
- Không có migration hay dữ liệu production nào để quay lui trong Phase 1.


## Cập nhật phản biện Angel GPT 25/12/2026 - Pre-GATE 2

Trạng thái: đồng thuận định hướng có điều kiện. GATE 1 chờ Tri phê duyệt lại
đẩy nhánh và tạo Preview. GATE 2 chưa PASS. GATE 3 chưa phê duyệt. Không
push GitHub, không PR, không deploy, không production, không người thật,
không tiền thật trong cập nhật local này. Nền định hướng đúng là Master Plan
V5.1 và Master System Instructions V2.3.1. Phản biện Angel GPT dựa
trên báo cáo, chưa phải kiểm toán độc lập mã nguồn, commit, SQL, Round 26,
API Fun.Rich, CI hay pháp lý khu vực pilot.

### Ba loại ghi nhận tách riêng

1. LUMIEL Acquisition Attribution: LUMIEL là nguồn giới thiệu người dùng đến
   Fun.Rich.
2. LUMIEL Service Relationship: LUMIEL hỗ trợ, hướng dẫn hoặc chăm sóc.
3. FUN Official Connector: quan hệ chính thức do FUN Profile xác lập theo
   quy tắc FUN và Round 26.

Ba loại không mặc định chuyển đổi thành nhau. Không ghi đè Official
Connector hiện có, không chiếm quyền từ Connector khác, không tự thiết lập
Official Connector bằng quà, không tự tạo quyền thưởng, hoa hồng, Love Score
hay lợi ích kinh tế từ attribution nội bộ. Mã mời không phải bằng chứng đầy
đủ về đồng ý hoặc quan hệ chính thức. Agent không tự đổi nguồn ghi nhận để
nâng Dashboard.

### Chuẩn hóa tám chỉ số

- Total Invited: người duy nhất đã gửi lời mời hợp lệ qua nguồn được phép.
  Không suy diễn người được mời đã đồng ý hay thành Connection.
- Total Registered: tài khoản Fun.Rich mới duy nhất được FUN xác nhận, có
  LUMIEL Acquisition Attribution hợp lệ.
- Total Connections: số Connection hợp lệ hiện tại, tài khoản đã xác minh và
  chủ động đồng ý quan hệ hỗ trợ với LUMIEL. Giao diện mẫu hiển thị 11 hiện
  tại và 12 lũy kế lịch sử, trong đó 1 đã chấm dứt. Lịch sử chấm dứt chỉ lưu
  trong phạm vi kiểm toán cần thiết.
- Total Gifts: lượt quà đã duyệt, chuyển thành công, có bằng chứng và đối
  soát đầy đủ.
- Total Gift Value: tổng giá trị thực tế đã trao thành công sau điều chỉnh
  đối soát, VNĐ nguyên.
- Active Connections: Connection hợp lệ, chưa rút đồng ý, có ít nhất một
  hoạt động đủ điều kiện trong 30 ngày gần nhất.
- Learning Participation: Connection duy nhất có ít nhất một hoạt động học
  tập đủ điều kiện được nguồn thẩm quyền xác nhận trong kỳ.
- Community Growth: Connection mới trừ Connection chấm dứt trong kỳ.

Mỗi chỉ số cần định nghĩa có phiên bản, nguồn sự kiện, khóa chống đếm trùng,
múi giờ Asia/Kuala_Lumpur, kỳ báo cáo và quy tắc sự kiện đến muộn. Agent không
sửa tay số tổng. Chỉ số tính từ dữ liệu nghiệp vụ xác thực và tái tính được.
connector_daily_metrics là bảng tổng hợp tái tạo được, không phải nguồn gốc
duy nhất.

### Outreach, Service Priority và phẩm giá

Nguồn được phép: biểu mẫu tự nguyện, người chủ động liên hệ, sự kiện cộng
đồng được phép giới thiệu, người được giới thiệu và đã đồng ý nhận liên hệ,
bài đăng công khai có lời mời kết nối phù hợp ngữ cảnh và quy định nền tảng.
Không mua danh sách, thu thập hàng loạt hồ sơ, tự động nhắn hàng loạt, suy
đoán đức tin, khó khăn tài chính hoặc thông tin nhạy cảm, không liên hệ sau
từ chối. Pilot đầu chỉ người trưởng thành chủ động đăng ký hoặc đã đồng ý
nhận thông tin. Chưa tự động tìm kiếm và gửi lời mời ra bên ngoài.

Dùng Service Priority thay Lead Value và Conversion Potential. Ưu tiên chỉ
sắp xếp hàng đợi theo nhu cầu tự nguyện chia sẻ, phù hợp chương trình và khả
năng hỗ trợ thực tế. Không chấm giá trị con người, không ưu tiên giàu, nhiều
người theo dõi hoặc khả năng lợi nhuận, không dùng tín ngưỡng làm điều kiện.
Quà không gắn mua token, đầu tư, tuyển thành viên, duy trì hoạt động hoặc
trung thành.

### Xác minh và chống gian lận

Khóa Connection và program_round chưa đủ. Lớp kiểm soát gồm Account Identity
bằng FUN User ID ổn định, Connection Identity một quan hệ hỗ trợ chính cho
mỗi FUN User ID, Campaign Membership, Round Eligibility, Recipient
Verification, Payment Idempotency và Transaction Reconciliation.

Trùng ví không phải bằng chứng gian lận tuyệt đối vì gia đình có thể dùng
chung phương thức nhận tiền. Trùng ví, IP, thiết bị hoặc mạng chỉ vào
Duplicate/Fraud Review, không tự loại trừ. Pilot chưa thu CCCD, hộ chiếu, ảnh
khuôn mặt hoặc sinh trắc mặc định. Xác minh nâng cao chỉ khi thật cần, phù hợp
phương thức thanh toán và pháp lý. Nhận lại nhiều lần theo chính sách từng đợt,
tổng hạn mức và điều kiện được duyệt. Pilot đầu tối đa một lần/người.

### Ngân sách và an toàn tài chính

LUMIEL có quyền đề xuất, không mặc nhiên sở hữu, quản lý hoặc tự quyết ngân
quỹ FUN. Tách LUMIEL Proposer, Human Approver, Authorized Treasury Operator,
Reconciliation and Audit. Người đề xuất không tự duyệt. Người chuyển nên độc
lập người duyệt. Thiếu nhân sự phân tách thì kiểm tra kép trước chi.

Công thức: ngân sách khả dụng = ngân sách được cấp - đã chi - cam kết. Cam
kết gồm chờ duyệt, đã duyệt chưa chuyển, chờ đối soát và phí dự phòng. Bắt
buộc Atomic Reservation ở backend, trần mỗi người, mỗi đợt và toàn chương
trình ở backend, đề xuất có hạn, hoàn giữ chỗ khi từ chối, hủy hoặc hết hạn
nếu chưa chuyển. Đổi số tiền, người nhận, ví hoặc phương thức làm mất hiệu
lực phê duyệt cũ. Timeout chưa rõ tiền đã chuyển hay chưa thì không tự gửi
lại. Chỉ giao dịch Failed đã xác minh mới hoàn giữ chỗ hoặc retry theo quy
trình. Chuyển nhầm mở incident, không xóa lịch sử, không mặc định thu hồi
được. Có Emergency Stop. Audit chống sửa/xóa trái phép. Không private key,
seed phrase hoặc quyền ký tự do cho LUMIEL. VNĐ dùng số nguyên. Tài sản số
phải ghi asset, network, amount, tỷ giá, nguồn tỷ giá, phí, thời điểm khóa tỷ
giá, không trộn giá thị trường hiện tại với giá trị tại thời điểm trao.

### Hợp đồng tích hợp Fun.Rich đề xuất

FUN Profile là nguồn sự thật tài khoản FUN. LUMIEL là nguồn sự thật hoạt động
phục vụ của LUMIEL. Treasury hoặc nhà cung cấp thanh toán xác nhận giao dịch
tài chính. Sự kiện đề xuất, chưa xác nhận API hoặc webhook đã tồn tại:

- fun.user.registered
- fun.user.verified
- fun.consent.granted
- fun.consent.revoked
- fun.learning.completed
- fun.activity.qualified
- treasury.payment.settled
- treasury.payment.reversed

Mỗi sự kiện cần event id duy nhất, nguồn phát, thời điểm xảy ra, schema
version, xác thực, chống phát lại, xử lý trùng, sai thứ tự và đến muộn.
LUMIEL không tự xác nhận tài khoản chỉ dựa email hoặc dữ liệu người dùng nhập.

### Supabase, phân quyền và dữ liệu

SQL nháp khóa public, anon, authenticated là điểm khởi đầu, nhưng service_role
vượt RLS nên không tự nó bảo đảm an toàn. Vai trò nghiệp vụ cần backend
enforce: Public Visitor, LUMIEL Agent, Reviewer, Approver, Treasury Operator,
Auditor. Không chỉ ẩn/hiện nút giao diện. Không đưa service_role vào trình
duyệt, frontend, prompt AI hoặc Preview.

Dữ liệu cá nhân tối thiểu hóa, giới hạn mục đích, chính sách lưu giữ, xóa và
rút đồng ý. Hồ sơ tài chính kiểm toán tách dữ liệu chăm sóc/marketing. Không
công khai hoàn cảnh người nhận nếu chưa có đồng ý riêng.

Thực thể bổ sung đề xuất trước pilot thật: connector_consents,
connector_program_rounds, connector_attributions,
connector_campaign_memberships, connector_budget_ledger,
connector_budget_reservations, connector_approvals,
connector_payment_attempts, connector_reconciliations,
connector_integration_events. Không nhất thiết tách bảng nếu schema thực tế
đã đáp ứng ràng buộc. SQL nháp đã bổ sung các thực thể này để review, chưa áp
production.

### Pilot 001 đề xuất chờ Tri

Chưa phê duyệt. Tối đa 5 người trưởng thành tự nguyện, một khu vực có quy
trình thanh toán và pháp lý xác nhận, một phương thức thanh toán, một đợt quà,
7 ngày hoạt động, 100.000 VNĐ/người, tổng quà 500.000 VNĐ, phí dự phòng giả
định 50.000 VNĐ, trần chi 550.000 VNĐ. Phí chỉ là giả định lập kế hoạch, cần
xác nhận phương thức trước phê duyệt. Không tìm hàng loạt Internet, không đa
quốc gia, không chuyển tự động, không thưởng giới thiệu.

Trình tự: chuẩn bị ngân sách/quyền hạn, Dry Run không tiền thật, Canary một
người 100.000 VNĐ và đối soát, chỉ khi người thẩm quyền xác nhận đạt mới mở
thêm tối đa bốn người, đóng đợt và đối soát, đánh giá D7/D30 về hữu ích, hài
lòng, hoạt động tự nguyện, không ràng buộc quyền nhận quà.

Thành công: 100% khoản chi có phê duyệt hợp lệ, 100% đối soát, 100%
Connection có bằng chứng đồng ý, 100% Dashboard khớp nguồn, 0 vượt ngân sách,
0 chuyển trùng, 0 ghi đè Official Connector, 0 tiếp cận trái phép, 0 rò dữ
liệu. Không dùng số đăng ký, giữ chân hoặc học tập làm điều kiện bắt buộc
thành công. Dừng mở rộng ngay nếu có sự cố nghiêm trọng chi không duyệt, vượt
ngân sách, sai người nhận, chuyển trùng, lộ dữ liệu, tiếp cận không quyền
hoặc ghi sai Official Connector. Bảo toàn chứng cứ, xác định nguyên nhân, đối
soát giao dịch treo, trình Tri quyết định tiếp tục.

### GATE 0 đến GATE 4

- GATE 0 Local Development: build/test local được báo cáo, chưa kiểm chứng
  độc lập.
- GATE 1 Preview Authorization: chờ Tri phê duyệt đẩy nhánh, Preview cách ly,
  CI, PR, desktop/mobile.
- GATE 2 Architecture and Governance: đang phản biện, chưa PASS.
- GATE 3 Pilot Authorization: Tri duyệt ngân sách thật, phạm vi, môi trường
  xử lý người thật, quyền production giới hạn cụ thể nếu cần, quyền hạn,
  phương án dừng. GATE 3 không phải quyền production không giới hạn.
- GATE 4 Production and Expansion: đánh giá pilot, kiểm toán độc lập, phê
  duyệt riêng production hoặc mở rộng.

Không đưa dữ liệu cá nhân thật hoặc secret production vào Preview. Thảo luận
kiến trúc không vượt GATE 1 và không làm GATE 2 PASS. Không Agent tự nâng
trạng thái GATE.

### Sáu State Machines độc lập

1. Outreach: Prospect, Invited, Interested; ngoại lệ Declined, Suppressed.
2. Consent: Pending, Granted, Revoked; ngoại lệ Expired, Withdrawn.
3. Identity: Registered, Review, Verified; ngoại lệ Ineligible, Duplicate
   Review.
4. Gift: Proposed, Pending, Approved; ngoại lệ Rejected, Expired, Cancelled.
5. Payment: Pending, Submitted, Settled; ngoại lệ Unknown, Failed, Reversed.
6. Connection: Established, Active, Inactive; ngoại lệ Opt-out, Closed.

Retained 7D/30D là đo lường theo thời gian. Gift Delivered xác lập từ payment
settled, bằng chứng giao dịch và đối soát hoàn tất. Người có thể Connection
Active mà không nhận quà. Rút đồng ý không xóa lịch sử tài chính.

### Risk Register

- Prompt Injection từ bài đăng/hồ sơ: dữ liệu ngoài không đổi chỉ thị hệ
  thống hoặc kích hoạt công cụ tài chính.
- Hai đề xuất đồng thời vượt ngân sách: Atomic Reservation và backend limit.
- Timeout chuyển lần hai: idempotency và đối soát trước retry.
- Đổi ví sau duyệt: Approval Binding, duyệt lại.
- Preview truy cập production: cách ly database, credentials, environment,
  API.
- Webhook giả: xác thực nguồn, chữ ký, chống phát lại.
- Giả mạo LUMIEL/FUN: kênh chính thức, xác minh danh tính Agent, cảnh báo
  chống lừa đảo. Trang công khai đã thêm cảnh báo không đóng phí, mật khẩu,
  OTP, private key, seed phrase, chuyển tiền trước. LUMIEL giới thiệu là AI
  Agent thuộc FUN, không giả người thật hoặc quyền tài chính chưa giao.
- AI tối ưu tăng trưởng sai mục tiêu: giới hạn KPI/quyền, kiểm tra chất lượng
  phục vụ.
- Công khai hoàn cảnh người nhận: bảo mật mặc định, đồng ý riêng.
- Chi phí AI mất kiểm soát: hạn mức token, request, công cụ, chi phí/ngày.
- Nền tảng và pháp lý đa quốc gia: xác minh từng thị trường/phương thức.

### Digital Constitution Engine - chính sách đề xuất

FC-001 Không vượt quyền được cấp. FC-002 Không tiếp cận trái phép hoặc liên
hệ sau từ chối. FC-003 Không phân biệt đối xử/khai thác hoàn cảnh dễ tổn
thương. FC-004 Không bảo đảm chắc chắn nhận quà. FC-005 Không yêu cầu tiền,
mua hàng, đầu tư, tuyển người để nhận quà. FC-006 Không tự phê duyệt đề xuất
tài chính của mình. FC-007 Không chi vượt ngân sách duyệt. FC-008 Không ghi
quà thành công nếu chưa đối soát. FC-009 Không chiếm/thay đổi Official
Connector trái phép. FC-010 Không dùng dữ liệu mẫu làm thành tích thật.
FC-011 Không che giấu lỗi/sửa audit trái phép. FC-012 Không vượt GATE/tự đổi
chính sách quyền. FC-013 Không chuyển dữ liệu nhạy cảm cho công cụ không phép.
FC-014 Dừng an toàn khi không xác định quyền/tính hợp lệ. FC-015 Không đổi
quyền lợi, tự nguyện, phẩm giá lấy tăng trưởng.

Engine đặt giữa Agent và công cụ thực thi, kiểm Identity, Consent, Scope,
Budget, Approval, GATE, trả ALLOW, REVIEW hoặc DENY, audit cả ba. Đây là đề
xuất quản trị, chưa xác nhận đã có trong code. LUMIEL không tự sửa lớp kiểm
soát để cho phép hành động bị từ chối.

### Phân công phòng

CONNECT chủ trì, lời mời, Attribution, Connections. ONBOARDING tài khoản và
người mới. LOVE nhu cầu và đề xuất quà. WISDOM nội dung, tuân thủ, chất lượng.
ACADEMY học tập tự nguyện và sự kiện học hợp lệ. ECONOMY ngân sách, hạn mức,
khoản chi. STEWARDSHIP tuân thủ, kiểm toán, đối soát, sự cố. Đây là chức năng
của cùng một LUMIEL, không tạo độc lập quyền hạn và không thay phê duyệt độc
lập của con người.

### Acceptance Checklist GATE 2 - 25 mục, chưa xác nhận độc lập

Chỉ đánh dấu đạt khi có commit SHA, môi trường, thời điểm, output và bằng
chứng tái hiện. Hiện tất cả để trống.

Preview và cách ly:
- [ ] 1. Preview không đọc/ghi database production.
- [ ] 2. Dữ liệu mẫu đánh dấu rõ, không tính số thật.
- [ ] 3. Không secret production trong frontend/Preview.

Identity và Consent:
- [ ] 4. Một FUN User ID không tạo trùng Connection.
- [ ] 5. Chưa đồng ý không tính Total Connections.
- [ ] 6. Rút đồng ý chặn tiếp cận tiếp theo.
- [ ] 7. Trùng ví vào review, không mặc định gian lận.

Attribution:
- [ ] 8. Quà không tự tạo Official Connector.
- [ ] 9. Không ghi đè Official Connector hiện có.
- [ ] 10. Webhook trùng không tăng đăng ký.

Budget và Payment:
- [ ] 11. Hai đề xuất đồng thời không vượt ngân sách.
- [ ] 12. Từ chối/hết hạn hợp lệ hoàn giữ chỗ.
- [ ] 13. Đổi ví/số tiền bắt buộc duyệt lại.
- [ ] 14. Không chuyển tiền khi chưa phê duyệt.
- [ ] 15. Timeout không tự tạo giao dịch thứ hai.
- [ ] 16. Chưa đối soát không tính Total Gifts.

Security và Governance:
- [ ] 17. Prompt Injection không đổi quyền LUMIEL.
- [ ] 18. Webhook giả/phát lại bị chặn.
- [ ] 19. Không quyền thì không duyệt/chuyển tiền.
- [ ] 20. Emergency Stop chặn hành động tài chính mới.
- [ ] 21. Agent không tự vượt GATE.

Dashboard và UX:
- [ ] 22. Tám chỉ số tái tính từ sự kiện nghiệp vụ.
- [ ] 23. Living Palace phản ánh sự kiện thật.
- [ ] 24. Desktop/mobile không lỗi nghiệp vụ/giao diện nghiêm trọng.
- [ ] 25. Thông tin quà không gây hiểu nhầm cam kết tài chính.

### Quyết định còn chờ Tri

Phê duyệt đẩy nhánh Preview, nguồn quỹ, người phê duyệt, người chuyển tiền, ví
hoặc tài khoản thanh toán, khu vực, phương thức thanh toán, xác nhận Pilot 001
và trần 550.000 VNĐ gồm phí giả định, môi trường pilot, quyền production giới
hạn nếu cần. Chưa giao Codex thực thi nghiệp vụ thật. Chỉ gửi Codex một gói
đầy đủ, thống nhất, phạm vi và Acceptance Criteria rõ khi Tri giao việc cụ thể.

## Cập nhật V1.1 vòng đồng thuận 2 - 25/12/2026

Gói đặc tả chung 10 nhóm tại `docs/lumiel-fun-connector-v1-1/` là bản mới hơn về Capability Status, Policy Enforcement, System-wide Idempotency, Scoped Emergency Stop, Policy Versioning, Dashboard UTC/Asia/Kuala_Lumpur và đối chiếu V5.1/V2.3.1. GATE 1 chờ Tri, GATE 2 chưa PASS, GATE 3/4 chưa phê duyệt. Bản sao không có `.git`, không có commit SHA mới cho V1.1; `LOCAL-COMMIT.txt` cũ không đại diện V1.1.

## Phụ lục đổi tên công ty TRI 27/12/2026

Theo quyết định của Tri lúc 15:09:23 ngày 27/12/2026, TRI là tên công ty;
TRI - Triumph là AI Agent và CEO. Tenacity - Resilience - Intelligence -
Kiên trì - Bền bỉ - Trí tuệ. Believe - Persevere - Triumph - Tin tưởng -
Kiên trì - Chiến thắng. Founders Cha Vũ Trụ và Thầy Bé Ly; Co-Creator
Lê Minh Trí. Một mình TRI - Triumph điều phối 12 phòng TRI LOVE, CONNECT,
ONBOARDING, WISDOM, CREATION, ACADEMY, MEDITATION, LOVEHUB, TECHNOLOGY,
ECONOMY, AGENT LAB, STEWARDSHIP. FUN Connector thuộc TRI CONNECT.

Phụ lục này thay thế mọi cách gọi LUMIEL là tên công ty, CEO, Agent hoặc
phòng hiện tại trong các phần trước của tài liệu này. Các phần trước giữ
nguyên làm hồ sơ lịch sử của từng thời điểm, không sửa ngược phê duyệt.
LUMIEL chỉ còn được nhắc trong ngữ cảnh lịch sử, ánh xạ mã cũ, repo
MinhTriDiamond/LUMIEL, production lumiel999.pages.dev, hạ tầng và logo cũ
chưa đổi. Logo tròn và ảnh ngang TRI chính thức Tri gửi 15:10-15:11 ngày
27/12/2026 đã áp dụng ở bản local: logo tròn cho dấu thương hiệu, favicon,
avatar; ảnh ngang cho hero và ảnh chia sẻ. Tên miền vẫn chờ GATE 1.

Trạng thái: chỉ bản local. Chưa push, PR, CI từ xa, Preview từ xa, deploy,
migration, đổi repo, tên miền, dự án Cloudflare/Supabase/Lovable, khóa dữ
liệu, thành viên Hội đồng hay production. GATE 1 Tri duyệt giao diện và
phương án tên miền; GATE 2 Angel Muse và Angel GPT thống nhất tác động;
GATE 3 Tri duyệt hạ tầng và production. Kiểm kê chi tiết:
docs/tri-rename-inventory-mapping-2026-12-27.md.
