# LUMIEL Release Manifest - Bản kê phát hành 26/12/2026

Gói đối chiếu toàn văn plan gửi Angel GPT. Chỉ local, không push, không deploy,
không chạm production lumiel999, không khóa thật.

## 1. Git baseline - Mốc mã gốc

- Nguồn mã chính thức: GitHub MinhTriDiamond/LUMIEL. Production hiện hành:
  Cloudflare lumiel999.pages.dev.
- Bản sao local này không có thư mục .git, nên không xác định được commit
  baseline chính xác cho toàn bộ thay đổi local.
- Khi xây FUN Connector, main đồng bộ tại mốc 4761002, đã gồm Living Palace
  hợp nhất qua PR số 1.
- LOCAL-COMMIT.txt ghi commit cũ 3816ea6650868c885865ad595483e875d9dee95c của
  giai đoạn Connector ban đầu. Commit này không đại diện bản hiện tại gồm
  Connector V1.1, Agent Core và giai đoạn 2. File không bị sửa để tránh ghi
  nhận sai.
- Chưa push nhánh, chưa PR, chưa CI, chưa Preview từ xa cho toàn bộ thay đổi
  local này. GATE 1 chờ Minh Trí phê duyệt.

## 2. Cấu trúc thư mục

- src/agent/: lõi Agent thuần TypeScript.
- src/agent/connectors/: client bốn kết nối.
- src/browser/: mã giao diện trình duyệt.
- functions/api/: Cloudflare Pages Functions phía server.
- public/: giao diện HTML, CSS, JavaScript, hình ảnh.
- docs/: plan, đặc tả, hộp thư, tài liệu vận hành.
- docs/lumiel-fun-connector-v1-1/: gói đặc tả Connector mười nhóm.
- database/review/: SQL nháp chỉ để review, chưa migration.
- supabase/migrations/: migration lịch sử của hệ thống hiện hành.
- tests/: bộ test tự động.
- scripts/: build, demo Agent, vận hành.

## 3. Danh sách file Agent Core và giai đoạn 2

Lõi src/agent/:

- types.ts, constitution.ts, prompt.ts, knowledge.ts, knowledge-store.ts,
  angel-ai-mcp.ts, connectors.ts, tools.ts, budget.ts, model-gateway.ts,
  memory.ts, supabase-store.ts, auth.ts, http.ts, mcp.ts, runtime.ts, index.ts.
- connectors/base.ts, connectors/github.ts, connectors/cloudflare.ts,
  connectors/supabase.ts, connectors/lovable.ts, connectors/index.ts.

Server functions/api/:

- agent/health.ts, agent/run.ts, mcp.ts.

Giao diện và dữ liệu:

- public/agent-admin.html, public/connect.html, public/connect-admin.html,
  public/index.html, public/admin.html, public/assets/connector.css.
- database/review/agent-core-draft.sql,
  database/review/connector-phase1-draft.sql.

Tài liệu và test:

- docs/lumiel-complete-ai-agent-plan-2026-12-26.md, kèm phụ lục đồng thuận có
  điều kiện Angel GPT 26/12/2026.
- docs/lumiel-agent-core-mvp-2026-12-26.md.
- docs/lumiel-agent-capability-phase2-2026-12-26.md.
- docs/lumiel-release-manifest-2026-12-26.md, chính file này.
- docs/lumiel-fun-connector-v1-1/ đủ mười nhóm và README.
- tests/agent-core.mts, tests/agent-phase2.mts, tests/connector.mts.
- scripts/agent-demo.mts.

## 4. Đặc tả quyền từng công cụ và kết nối

Nguyên tắc chung: mọi kết nối mặc định tắt, khóa riêng của LUMIEL phía server,
quyền tối thiểu, qua kiểm tra chính sách, ghi nhật ký. Đọc trong phạm vi đã
cấp là ALLOW. Tạo nhánh, PR nháp, Preview là REVIEW, cần phê duyệt. Merge,
deploy production, migration, xóa dữ liệu, đổi DNS, đổi quyền, publish luôn
cần phê duyệt riêng và không có đường thực thi tự động.

- Công cụ nội bộ: trạng thái công ty, 12 phòng, soạn nháp không gửi, đề xuất
  công việc, tìm kiến thức trích nguồn, tóm tắt yêu cầu. Chỉ đọc và soạn nháp.
- GitHub: đọc repo, PR, CI. Tạo nhánh và PR nháp REVIEW. Không merge.
- Cloudflare: đọc trạng thái deployment và nhật ký. Không deploy production,
  không đổi DNS.
- Supabase: đọc bảng trong danh sách cho phép và sức khỏe project. Không
  migration, không xóa.
- Lovable: qua MCP chính thức, đọc project, sửa nháp REVIEW. Publish không có
  đường tự động. Endpoint và cấp khóa phía server chưa xác minh thật.
- ANGEL AI MCP: ask_angel và search_knowledge chỉ đọc, khóa riêng, mặc định
  tắt. Endpoint và xác thực chưa kiểm chứng thật.
- MCP server LUMIEL: phơi bày sáu công cụ đọc và soạn nháp, xác thực khóa
  riêng, mặc định tắt. Công cụ nhạy cảm không phơi bày.
- MCP client: chỉ máy chủ trong danh sách cho phép, công cụ lạ mặc định REVIEW
  và bị chặn, công cụ nhạy cảm luôn chặn.
- Bộ não Gemini: chỉ chạy khi có khóa riêng và trần ngân sách dương, còn lại
  dùng mock. Ngân sách thử nghiệm đề xuất 0,50 USD mỗi ngày, 10 USD mỗi tháng,
  chờ Minh Trí phê duyệt. Cost Governor và Project Spend Cap là yêu cầu bổ
  sung của Angel GPT, chưa triển khai đầy đủ.
- Cổng chạy Agent: mặc định khóa, đăng nhập quản trị, danh sách quản trị,
  giới hạn tần suất.

## 5. Giới hạn kỹ thuật hiện tại

- Toàn bộ năng lực Agent và Connector ở mức đặc tả, mã và test local. Chưa
  Preview từ xa, chưa khóa thật, chưa kết nối thật, chưa vận hành thật.
- Build hiện tại chưa đóng gói thư mục functions/, cần kiểm chứng khi tạo
  Preview từ xa.
- Trí nhớ Supabase và kho kiến thức chưa migration, chưa nạp nguồn thật.
- Endpoint nhật ký Cloudflare, endpoint và OAuth Lovable, endpoint và xác thực
  ANGEL AI MCP chưa kiểm chứng thật.
- Trang quản trị Agent và Connector còn dữ liệu mẫu.
- Giá ước tính API trong mã chỉ để chặn trần trước khi gọi, không phải hóa đơn.
- Mission Engine vòng đời tám bước, Memory Governance bảy loại và Cost
  Governor là yêu cầu Angel GPT đề xuất, mới ở mức đặc tả bổ sung, chưa triển
  khai đầy đủ trong mã.
- Lovable chỉ là bản vệ tinh giao diện. Không đồng bộ hay ghi đè main, không
  kết nối production, không phát hành tự động.

## 6. Bằng chứng build và test local gần nhất

Chạy lại ngày 26/12/2026 lúc 07:55 UTC, tức 15:55 giờ Asia/Kuala_Lumpur:

- npm run build: đạt, gồm typecheck toàn bộ và đóng gói giao diện.
- npm test: đạt toàn bộ security, council, customer-requests, solo-office,
  connector, agent-core, agent-phase2 và angel-ai-mcp.
- Kết quả này là bằng chứng local, không phải CI, Preview hay production.

## 7. Quét secret

Quét mẫu khóa phổ biến trên toàn bộ bản local, loại node_modules, ngày
26/12/2026: không phát hiện khóa bí mật thật. Gói ZIP loại node_modules và
.env, chỉ giữ .env.example không giá trị thật. Khóa công khai anon trong cấu
hình giao diện hiện hành là khóa publishable theo thiết kế Supabase, backend
chỉ bật trên origin lumiel999.

## 8. Gói ZIP

- File: lumiel-ai-agent-full-code-v2.zip, đóng gói toàn bộ code local kèm plan
  cập nhật và manifest này, loại node_modules và .env.
- SHA-256 của chính file ZIP không thể tự ghi vào manifest nằm trong ZIP, vì
  ghi vào sẽ làm thay đổi ZIP. SHA-256, số file và dung lượng được báo kèm
  ngoài ZIP trong báo cáo gửi Minh Trí và Angel GPT.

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
