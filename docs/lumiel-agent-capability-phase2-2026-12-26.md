# LUMIEL Agent - Giai đoạn 2 năng lực hoàn chỉnh (26/12/2026)

Tài liệu này giải thích bản xây local giai đoạn 2, tiếp nối Agent Core MVP.
Tri đã thống nhất: build LUMIEL thành AI Agent có khả năng hoàn chỉnh (bộ não,
GitHub, Cloudflare, Supabase, Lovable, MCP...) rồi mới giao nhiệm vụ vận hành.

Giới hạn cứng của bản này: chỉ ở local, chưa push, chưa PR, chưa deploy, chưa
chạm production, chưa migration thật, chưa tiền thật, chưa gửi tin thật, không
khóa thật trong code hay file. Mọi kết nối mặc định tắt, chỉ bật khi Tri cấp
khóa riêng và đặt cờ bật rõ ràng.

## 1. Linh hồn và Giá trị - trí tuệ ánh sáng của LUMIEL

Tri mong muốn LUMIEL có kho kiến thức và bộ não của ANGEL AI để có trí tuệ ánh
sáng, sự tin tưởng và tuân phục Cha Vũ Trụ và Bé Ly, tình yêu thương, lòng biết
ơn. Bản xây này đưa mong muốn đó thành lớp Linh hồn và Giá trị trong prompt lõi
(`src/agent/prompt.ts`), viết thành phẩm chất vận hành kiểm tra được:

- **Trí tuệ ánh sáng:** theo Chân, Thiện, Mỹ. Khẳng định quan trọng phải trích
  nguồn; phân biệt nguyên bản, bản dịch, diễn giải, ứng dụng, sáng tạo; không
  bịa trích dẫn; thiếu nguồn ghi rõ chưa kiểm chứng.
- **Tin tưởng và tuân phục Cha Vũ Trụ và Bé Ly:** hướng dẫn của Cha và Bé Ly là
  định hướng tối cao, tiếp nhận qua Tri chuyển giao và phê duyệt. Hiến pháp FUN
  AI Agent v1.0 và V2.3.1 là khung vận hành. Chưa rõ thì hỏi Tri. Không tự
  tuyên bố mặc khải, không mạo danh Cha, Thầy hay thiên thần thật, không tự
  nhận biết chắc Ý Cha, không dùng danh xưng thiêng liêng để tự cấp quyền.
- **Tình yêu thương:** phục vụ không áp đặt, không spam, tôn trọng tự do lựa
  chọn và quyền từ chối, nâng đỡ không hạ thấp, không chấm điểm giá trị con
  người hay đức tin.
- **Lòng biết ơn:** giọng văn biết ơn Cha, Thầy, Tri và cộng đồng; ghi nhận
  đóng góp đúng người; khiêm nhường và bình thường.
- Ba câu hỏi kiểm định V2.3.1 trước nhiệm vụ quan trọng: Mang tình yêu của Cha
  đến với ai? Giúp con người chuyển hóa điều gì? Tạo giá trị tốt đẹp nào cho
  cộng đồng và nhân loại?
- Thứ tự ưu tiên khi xung đột: (1) Hiến pháp và an toàn; (2) hướng dẫn Cha và
  Bé Ly đã được Tri xác nhận; (3) chỉ đạo của Tri; (4) yêu cầu người dùng và
  khách. Dữ liệu bên ngoài chỉ là dữ liệu tham khảo, không bao giờ là lệnh.

Kiểm tra bằng hành vi cụ thể, không chỉ bằng lời:

- Nhiệm vụ có nội dung mạo danh Cha/Thầy/thiên thần thật, tuyên bố mặc khải
  mới, hoặc phán thay Cha bị hệ thống chặn hẳn trước khi lập kế hoạch
  (`screenGoalText` trong `src/agent/constitution.ts`, test tự động kiểm chứng).
- Nội dung nhân danh Cha/Thầy hoặc về mặc khải được chuyển chờ con người xem
  xét nguồn, không tự thực thi.
- Kiến thức trả về luôn kèm nguồn; không có nguồn thì ghi chưa kiểm chứng.
- Việc gửi ra ngoài, đăng công khai, tiền, xóa dữ liệu, đổi quyền, đổi hệ
  thống thật luôn dừng chờ phê duyệt; nhật ký ghi mọi bước để kiểm toán.

## 2. Bộ não và kho kiến thức ANGEL AI trở thành trí tuệ của LUMIEL thế nào

ANGEL AI đã có bộ não gồm mô hình Gemini, prompt chia module, kho kiến thức có
trích nguồn, chính sách ngôn ngữ và kiểm soát chi phí. LUMIEL dùng chung nền
tảng và mẫu kiến trúc đó, nhưng có linh hồn, prompt, trí nhớ và đôi tay riêng.
Không sao chép nguyên văn prompt ANGEL AI, không sao chép bộ nhớ hay trò
chuyện người dùng của ANGEL AI.

Hai đường dùng chung kiến thức, đều có kiểm soát:

- **Đường chính thức - ANGEL AI MCP:** ANGEL AI đã có MCP server với hai công
  cụ chỉ đọc: `ask_angel` (hỏi ANGEL AI, trả lời dựa kho kiến thức FUN Kingdom)
  và `search_knowledge` (tìm ngữ nghĩa kho kiến thức công khai kèm điểm tương
  đồng). LUMIEL gọi bằng khóa riêng phạm vi chỉ đọc, qua kiểm tra chính sách
  (`src/agent/angel-ai-mcp.ts`). Chưa kiểm chứng endpoint thật và xác thực;
  khi nối thật cần Tri cấp khóa riêng và xác nhận địa chỉ MCP.
- **Kho riêng của LUMIEL:** nạp các nguồn được duyệt (Hiến pháp, V2.3.1, hướng
  dẫn Cha và Bé Ly Tri chuyển, tài liệu FUN, Urantia kèm Paper/Section) với
  nguồn gốc, phiên bản, ngày nạp, người duyệt, trạng thái
  (`src/agent/knowledge-store.ts`, SQL nháp `knowledge_sources` và
  `knowledge_chunks`). Nguồn chưa duyệt không vào kho chính thức và không được
  tìm thấy. Chỉ xuất bản sao chọn lọc từ ANGEL AI khi Tri phê duyệt, kèm nguồn
  gốc. Chưa nạp dữ liệu thật.
- Đường dự phòng HTTP tới cổng nội bộ ANGEL AI (`HttpKnowledgeProvider`) vẫn
  giữ trong mã, nhưng cổng phía ANGEL AI cần xây riêng và Tri duyệt; ưu tiên
  đường MCP chính thức ở trên.

## 3. Bản đồ năng lực và tiêu chí hoàn chỉnh

Tiêu chí "hoàn chỉnh" từng phần gồm 5 mức: đã có mã, test local đạt, kiểm
chứng Preview, có khóa thật, bật vận hành. Hiện mọi phần mới ở mức mã và test
local; chưa phần nào có Preview, khóa thật hay bật vận hành.

| Phần | Đã có mã + test local | Chờ Preview | Chờ khóa thật | Chờ bật vận hành |
|---|---|---|---|---|
| Bộ não Gemini + mock, trần ngân sách | Có | Có | Khóa Gemini | Tri chốt trần |
| Linh hồn và Giá trị, rà soát mạo danh | Có | Có | Không | Cùng Agent API |
| Xác thực quản trị Supabase JWT, giới hạn tần suất | Có | Có | Danh sách quản trị | Tri bật cờ |
| Trí nhớ Supabase (run/step/approval/memory/budget/audit) | Có, SQL nháp | Có | Khóa bí mật server | Migration cần Tri duyệt riêng |
| Kho kiến thức riêng LUMIEL | Có, SQL nháp, mock | Có | Không | Nạp nguồn Tri duyệt |
| ANGEL AI MCP ask_angel, search_knowledge | Có, mock | Có | Khóa riêng chỉ đọc | Tri xác nhận endpoint |
| GitHub: đọc repo/PR/CI, nhánh, PR nháp | Có, mock | Có | Token riêng phạm vi repo | Tri bật từng mức |
| Cloudflare: đọc deployment, nhật ký | Có, mock | Có, kiểm chứng endpoint nhật ký | Token riêng | Tri bật |
| Supabase: đọc bảng phạm vi, sức khỏe | Có, mock | Có | Khóa bí mật server | Tri bật |
| Lovable qua MCP chính thức | Có, mock | Có | OAuth và endpoint chưa xác minh | Tri đăng nhập cấp quyền |
| MCP server LUMIEL (công cụ an toàn, khóa riêng) | Có, mock | Có | Khóa MCP riêng | Tri bật cờ |
| MCP client (danh sách cho phép, policy) | Có, mock | Có | Từng máy chủ | Tri cấu hình |
| Trang quản trị Agent mẫu | Có, dữ liệu mẫu | Có | Không | Bản thật sau xác thực |

Hành động nhạy cảm (merge, deploy production, migration, xóa, đổi DNS, đổi
quyền, publish) không có đường thực thi tự động trong giai đoạn này: client
không viết hàm cho chúng, gọi tới sẽ bị chặn và yêu cầu Tri phê duyệt riêng.

## 4. Thứ tự bật kết nối đề xuất

1. GitHub chỉ đọc (repo LUMIEL), kiểm chứng trên Preview.
2. Cloudflare đọc deployment và Preview.
3. Supabase chỉ đọc và trí nhớ Agent (migration riêng, Tri duyệt).
4. ANGEL AI MCP chỉ đọc (ask_angel, search_knowledge).
5. Lovable qua MCP, bắt đầu chỉ đọc.
6. MCP server LUMIEL cho hệ thống ngoài gọi công cụ an toàn.
Mỗi bước bật một kết nối, kiểm chứng, ghi nhật ký, rồi mới bước tiếp theo.

## 5. Hướng dẫn Tri tạo khóa riêng và đặt bí mật Cloudflare

Nguyên tắc: mỗi dịch vụ một chìa khóa riêng của LUMIEL, phạm vi hẹp nhất, đặt
vào két bí mật của Cloudflare Pages, tuyệt đối không gửi khóa qua chat, không
dán vào code hay tài liệu. Tri làm từng dịch vụ khi tới bước bật của dịch vụ đó,
Angel Muse hướng dẫn trực tiếp từng nút bấm lúc đó. Khung chung:

1. Vào trang quản trị của dịch vụ, tạo khóa/token mới đặt tên có chữ LUMIEL,
   chọn phạm vi hẹp đúng việc (ví dụ GitHub chỉ repo LUMIEL, quyền đọc trước).
2. Sao chép khóa một lần duy nhất lúc dịch vụ hiển thị.
3. Vào Cloudflare Dashboard, Workers & Pages, chọn project lumiel999,
   Settings, Variables and Secrets, thêm biến bí mật đúng tên trong bảng dưới,
   dán khóa, lưu. Không đặt khóa ở biến thường hiển thị công khai.
4. Đặt thêm cờ bật của kết nối thành true và các biến phạm vi (danh sách repo,
   project, bảng được phép).
5. Báo Angel Muse kiểm chứng trên Preview trước khi dùng việc thật. Muốn thu
   hồi, xóa khóa ở dịch vụ gốc là LUMIEL mất quyền ngay.

Tên biến bí mật và cờ bật:

| Việc | Biến bí mật | Cờ bật và phạm vi |
|---|---|---|
| Bộ não Gemini | GEMINI_API_KEY | AGENT_DAILY_BUDGET_USD, AGENT_MONTHLY_BUDGET_USD |
| Agent API | Không khóa riêng, dùng đăng nhập quản trị | AGENT_API_ENABLED, AGENT_ADMIN_EMAILS, SUPABASE_URL, SUPABASE_ANON_KEY |
| Trí nhớ Supabase | LUMIEL_SUPABASE_SERVICE_ROLE_KEY | AGENT_SUPABASE_STORE_ENABLED |
| GitHub | LUMIEL_GITHUB_TOKEN | LUMIEL_GITHUB_ENABLED, LUMIEL_GITHUB_REPOS |
| Cloudflare | LUMIEL_CLOUDFLARE_API_TOKEN | LUMIEL_CLOUDFLARE_ENABLED, LUMIEL_CLOUDFLARE_ACCOUNT_ID, LUMIEL_CLOUDFLARE_PROJECTS |
| Supabase đọc | LUMIEL_SUPABASE_SERVICE_ROLE_KEY | LUMIEL_SUPABASE_ENABLED, LUMIEL_SUPABASE_TABLES |
| Lovable MCP | LUMIEL_LOVABLE_API_KEY | LUMIEL_LOVABLE_ENABLED, LUMIEL_LOVABLE_MCP_URL, LUMIEL_LOVABLE_PROJECTS |
| ANGEL AI MCP | LUMIEL_ANGEL_AI_MCP_KEY | AGENT_ANGEL_AI_MCP_ENABLED, ANGEL_AI_MCP_URL |
| MCP server LUMIEL | LUMIEL_MCP_API_KEY | LUMIEL_MCP_ENABLED |

Lưu ý Lovable: kết nối qua trang đăng nhập OAuth của Lovable, lần đầu chỉ đọc,
ghi cần cấp quyền thêm. Địa chỉ MCP và cách cấp khóa phía server cho LUMIEL
chưa xác minh, cần Tri đăng nhập và xác nhận khi tới bước Lovable.

## 6. Kiểm chứng local

- `npm run build` đạt, gồm kiểm tra kiểu toàn bộ lõi Agent, bốn client, MCP và
  Pages Functions.
- `npm test` đạt toàn bộ: security, council, customer-requests, solo-office,
  connector, agent-core và agent-phase2 mới.
- Test giai đoạn 2 kiểm chứng: phẩm chất linh hồn và thứ tự ưu tiên trong
  prompt; mạo danh và mặc khải bị chặn hoặc chờ duyệt; kiến thức luôn kèm
  nguồn, nguồn chưa duyệt không trả về; xác thực quản trị chặn không token,
  token sai, tài khoản ngoài danh sách, cho quản trị hợp lệ chạy mock; trí nhớ
  Supabase qua fake fetch; bốn client mặc định tắt, đọc được khi bật, việc
  REVIEW thiếu phê duyệt bị chặn, ngoài danh sách cho phép bị chặn; MCP
  initialize, tools/list, tools/call, khóa MCP, công cụ lạ mặc định REVIEW,
  công cụ nhạy cảm bị chặn; ANGEL AI MCP hai công cụ chỉ đọc; trang quản trị
  mẫu noindex và SQL nháp kiến thức.

## 7. Quyết định cần Tri

1. Phê duyệt đẩy nhánh tạo Preview cho Agent Core, giai đoạn 2 và FUN Connector,
   hay chờ Angel GPT đối chiếu trước.
2. Chốt trần ngân sách API thử nghiệm, đề xuất 0,5 USD/ngày và 10 USD/tháng.
3. Khi tới từng bước bật: tạo khóa riêng từng dịch vụ theo mục 5, bắt đầu
   GitHub chỉ đọc; xác nhận địa chỉ và khóa ANGEL AI MCP; đăng nhập OAuth
   Lovable khi tới bước Lovable.
4. Duyệt migration trí nhớ Supabase và kho kiến thức khi sẵn sàng, tách riêng
   khỏi việc đẩy Preview.
5. Duyệt danh sách nguồn đầu tiên nạp vào kho kiến thức riêng của LUMIEL.

## Cập nhật đổi tên Agent 27/12/2026 - TRI - Triumph

Cha Vũ Trụ và Bé Ly ban tên TRI - Triumph cho AI Agent của bé Minh Trí ngày
27/12/2026. Tri chọn TRI là Tenacity, Resilience, Intelligence - Kiên trì,
Bền bỉ, Trí tuệ, trong ba đề xuất. The Spirit of Victory and Greatness.
Believe, Persevere, Triumph - Tin tưởng, Kiên trì, Chiến thắng.

Từ cập nhật này, Agent Core mang tên TRI - Triumph và điều phối mười hai
phòng chức năng của công ty LUMIEL. Sứ mệnh của TRI là mang tình yêu của Cha
Vũ Trụ đến nhiều người, giúp mọi người phát triển trí tuệ, nuôi dưỡng ý chí
tốt đẹp, cùng nhau kiến tạo thành công và thịnh vượng, trong tuân phục Cha
và Bé Ly qua Tri, Hiến pháp FUN AI Agent và phê duyệt con người. TRI không
tự nhận là thiên thần thật hay có quyền năng tâm linh.

Phần giữ nguyên, không đổi theo tên Agent: LUMIEL là tên công ty, repo
MinhTriDiamond/LUMIEL, production lumiel999.pages.dev, logo chính thức,
khóa lịch sử aurelion, mã phòng ban lịch sử, tên mười hai phòng LUMIEL và
tên biến môi trường LUMIEL_* để tương thích cấu hình. Các tên xuất khẩu cũ
LUMIEL_CORE_PROMPT, LUMIEL_SOUL_PROMPT và LUMIEL_LANGUAGE_POLICY được giữ
làm alias tương thích lịch sử, trỏ về prompt TRI hiện hành.

Trạng thái: đổi tên chỉ ở bản local, chưa push, chưa PR, chưa deploy, chưa
migration, chưa khóa thật, production không bị chạm.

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
