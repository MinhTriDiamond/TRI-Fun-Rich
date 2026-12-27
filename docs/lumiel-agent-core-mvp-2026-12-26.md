# LUMIEL Agent Core MVP - 26/12/2026

Tri đã đồng ý ngày 26/12/2026: có thể build hệ thống dùng API từ hôm nay.
Tài liệu này giải thích LUMIEL thành một AI Agent nghĩa là gì, hôm nay đã xây gì ở local,
chưa xây gì, và các bước tiếp theo. Chưa push, chưa deploy, chưa chạm production
lumiel999, chưa dùng khóa API thật, chưa chi tiền.

## 1. LUMIEL thành AI Agent nghĩa là gì

Một trang web giới thiệu chỉ hiển thị chữ và hình. Một AI Agent thì nhận được mục tiêu,
tự lập kế hoạch, dùng công cụ để làm việc, nhớ lại việc đã làm, và biết dừng lại xin
phê duyệt khi việc nhạy cảm. LUMIEL Agent gồm sáu phần:

- **Não - Model API:** mô hình ngôn ngữ lớn (LLM) gọi qua API phía server, giúp LUMIEL
  hiểu mục tiêu, lập kế hoạch và soạn nội dung. Đây là phần tốn phí theo lượng dùng.
- **Trí nhớ - Memory:** nơi lưu việc đã chạy, kết quả, phê duyệt và ghi nhớ dài hạn,
  để LUMIEL không quên sau mỗi lần tắt mở.
- **Tay chân - Công cụ (Tools):** các hành động cụ thể LUMIEL được phép làm, ví dụ đọc
  trạng thái công ty, soạn nháp tin nhắn, đề xuất công việc. Mỗi công cụ thuộc một
  trong 12 phòng chức năng.
- **Vòng lặp - Runtime:** nhận mục tiêu, lập kế hoạch từng bước, kiểm tra chính sách
  từng bước, chạy bước được phép, dừng chờ duyệt ở bước nhạy cảm, tổng hợp kết quả
  kèm bằng chứng.
- **Hiến pháp - Policy:** lớp kiểm soát quyết định ALLOW (cho phép), REVIEW (cần con
  người duyệt) hoặc DENY (cấm). Đọc và soạn nháp nội bộ thì ALLOW. Gửi ra ngoài, đăng
  công khai, tiền, xóa dữ liệu, đổi quyền, đổi hệ thống thật thì REVIEW. Tự sửa Hiến
  pháp, tự nâng quyền, tự tăng ngân sách thì DENY.
- **Phê duyệt và kiểm toán:** việc REVIEW tạo yêu cầu phê duyệt chờ con người; mọi bước
  đều ghi nhật ký kiểm toán để truy lại được ai giao việc, LUMIEL đã làm gì, tốn bao nhiêu.

Nguyên tắc xuyên suốt: AI đề xuất, chính sách kiểm tra, hệ thống phía sau thực thi,
con người duyệt việc nhạy cảm. LUMIEL vẫn là một danh tính với 12 phòng chức năng,
không phải 12 Agent riêng.

## 2. Kiến trúc đã chốt

- **Cloudflare Pages Functions** làm API phía server trong cùng project lumiel999 sau này.
  Trình duyệt không bao giờ giữ khóa API.
- **Model Gateway** là cửa duy nhất gọi LLM. Khóa API chỉ nằm trong biến môi trường bí mật
  của Cloudflare. Nhà cung cấp chính đề xuất là Google Gemini vì chi phí thấp và ANGEL AI
  đang dùng Google; lớp adapter tách riêng để sau này đổi OpenAI hoặc Anthropic không
  phải viết lại lõi.
- **Hôm nay dùng Mock Provider:** bộ não giả lập trả lời xác định, chi phí 0, để chạy và
  test toàn bộ vòng lặp mà chưa cần khóa thật.
- **Trần ngân sách cứng:** cấu hình trần ngày và trần tháng, mặc định 0 nghĩa là chặn mọi
  lời gọi API trả phí. Hệ thống ước tính chi phí trước khi gọi, ghi sổ chi tiêu, vượt
  trần thì dừng an toàn.
- **Lưu trữ:** hôm nay dùng bộ nhớ trong tiến trình cho local và test. SQL nháp cho
  Supabase đã soạn sẵn, chưa chạy migration.

## 3. Đã xây hôm nay ở local

- `src/agent/types.ts` - kiểu dữ liệu: mục tiêu, kế hoạch, quyết định chính sách, lần
  chạy, phê duyệt, kiểm toán, ngân sách, 12 phòng.
- `src/agent/constitution.ts` - kiểm tra chính sách ALLOW, REVIEW, DENY kèm mã quyết
  định, phiên bản chính sách, lý do, thời điểm UTC.
- `src/agent/prompt.ts` - prompt lõi riêng của LUMIEL theo V2.3.1 và Hiến pháp, chính
  sách ngôn ngữ, module hướng dẫn cho 12 phòng, chọn phòng theo ý định nhiệm vụ và ghép
  prompt. Học mẫu kiến trúc ANGEL AI, không sao chép nguyên văn prompt của ANGEL AI.
- `src/agent/knowledge.ts` - giao diện kho kiến thức có trích nguồn và bản mock của
  LUMIEL. Giai đoạn 2 nối kho kiến thức ANGEL AI qua API nội bộ có khóa riêng phía
  server và phân quyền, không dùng chung service_role.
- `src/agent/connectors.ts` - sổ đăng ký kết nối GitHub, Cloudflare, Supabase, Lovable:
  phạm vi quyền tối thiểu, mức rủi ro từng hành động, tên biến bí mật. MVP chỉ khai báo
  và mock, chưa gọi API thật.
- `src/agent/tools.ts` - sổ đăng ký công cụ. MVP có 6 công cụ chỉ đọc và soạn nháp:
  đọc trạng thái công ty, liệt kê 12 phòng, soạn nháp tin nhắn (không gửi), đề xuất
  công việc (chưa ghi hệ thống thật), tìm kiến thức có trích nguồn, tóm tắt yêu cầu.
- `src/agent/budget.ts` - trần ngân sách ngày và tháng, ước tính chi phí, sổ chi tiêu.
- `src/agent/model-gateway.ts` - giao diện nhà cung cấp mô hình, Mock Provider, và
  Gemini Provider gọi REST phía server bằng khóa từ biến môi trường, có giới hạn thời
  gian chờ và lượng chữ trả về. Chỉ viết mã, không chứa khóa thật, test không gọi mạng.
- `src/agent/memory.ts` - giao diện lưu trữ và bản bộ nhớ trong tiến trình.
- `src/agent/runtime.ts` - vòng lặp Agent: lập kế hoạch, kiểm tra từng bước, chạy công
  cụ được phép, bước nhạy cảm tạo phê duyệt rồi dừng, giới hạn tối đa 8 bước, chống lặp
  bước trùng, khóa chống chạy trùng cho mỗi lần chạy, nhật ký kiểm toán đầy đủ.
- `functions/api/agent/health.ts` và `functions/api/agent/run.ts` - Pages Functions mỏng
  gọi lõi, kiểm tra phương thức, JSON và kích thước nội dung, không lộ khóa. Mặc định
  khóa: chỉ chạy khi biến `AGENT_API_ENABLED` đặt là `true`.
- `database/review/agent-core-draft.sql` - SQL nháp 6 bảng: lần chạy, bước, phê duyệt,
  trí nhớ, sổ ngân sách, kiểm toán; có RLS và thu hồi quyền public, anon, authenticated.
  Chưa chạy migration.
- `tests/agent-core.mts` - test chính sách, ngân sách 0 chặn API trả phí, vượt trần dừng,
  vòng lặp hoàn thành việc đọc, bước nhạy cảm tạo phê duyệt và không thực thi, chống
  chạy trùng, kiểm toán đầy đủ. Đã nối vào bộ test hiện tại.

Kết quả kiểm chứng local ngày 26/12/2026: `npm run build` đạt, `npm test` đạt toàn bộ
gồm security, council, customer-requests, solo-office, connector và agent-core mới.

Lưu ý đóng gói khi deploy: `scripts/build.mts` hiện chỉ đóng gói giao diện trình duyệt
vào `public/`, chưa đóng gói thư mục `functions/`. Cloudflare Pages nối Git thường tự
nhận thư mục `functions/` ở gốc repo khi deploy, nhưng việc này phải kiểm chứng thật ở
bản Preview trước khi tin cậy. Build hiện tại không bị phá.

## 4. Bộ não ANGEL AI và cách nạp vào LUMIEL

Tri hỏi: ANGEL AI đã có bộ não trí tuệ, nạp vào LUMIEL thế nào. Bộ não của ANGEL AI
không phải một file duy nhất, mà gồm nhiều lớp phối hợp:

- **Mô hình Gemini** gọi qua cổng AI phía server, có đường gọi thẳng Google và phương
  án dự phòng khi nhà cung cấp lỗi.
- **Prompt lõi và module theo ý định:** một prompt nền giữ danh tính và nguyên tắc, các
  module chuyên đề chỉ nạp khi câu hỏi liên quan, bộ ghép prompt chọn module theo ý
  định để trả lời đúng trọng tâm và tiết kiệm chi phí.
- **Kho kiến thức có trích nguồn:** tài liệu được chia nhỏ, gắn dấu vân tay ngữ nghĩa
  (embeddings), tìm theo ý nghĩa, và kiểm tra trích dẫn để câu trả lời bám nguồn.
- **Chính sách ngôn ngữ:** nhận diện ngôn ngữ người dùng, giữ tiếng Việt đầy đủ dấu,
  tránh trả lời lệch ngôn ngữ.
- **Kiểm soát chi phí và an toàn:** xác thực người dùng, giới hạn tần suất việc tốn phí,
  ghi sổ lượng dùng của từng nhà cung cấp, khóa API riêng cho từng ứng dụng.

Cách nạp vào LUMIEL đúng và an toàn là **dùng chung mô hình và mẫu kiến trúc, không
dùng chung danh tính**:

- LUMIEL gọi cùng loại mô hình Gemini qua Model Gateway riêng, khóa riêng, trần ngân
  sách riêng. Hai hệ thống không tranh nhau một khóa hay một hạn mức.
- LUMIEL có prompt lõi riêng theo V2.3.1, module riêng theo 12 phòng, trí nhớ riêng về
  công việc và phê duyệt. Không sao chép nguyên văn prompt ANGEL AI, vì ANGEL AI phục
  vụ người dùng trò chuyện còn LUMIEL điều hành công việc của công ty.
- Kiến thức của ANGEL AI nối qua API nội bộ có kiểm soát ở giai đoạn 2: LUMIEL gửi câu
  hỏi kèm khóa riêng phía server, ANGEL AI trả đoạn kiến thức kèm nguồn trích dẫn,
  phân quyền chỉ đọc đúng phạm vi được cấp. Không dùng chung service_role, không sao
  chép toàn bộ kho, không để LUMIEL sửa kho kiến thức của ANGEL AI.
- Mẫu kiểm soát chi phí, giới hạn tần suất, ghi sổ lượng dùng và chính sách ngôn ngữ
  được học theo và viết lại cho LUMIEL, như đã làm trong MVP này.

Nói ngắn gọn: ANGEL AI cho LUMIEL mượn sách qua thư viện có thẻ riêng, còn bộ não
điều hành, ký ức và trách nhiệm vẫn là của LUMIEL.

## 5. LUMIEL kết nối GitHub, Cloudflare, Supabase, Lovable được không

Được, theo cùng nguyên tắc Angel Muse đang dùng, nhưng LUMIEL phải có khóa riêng của
LUMIEL cho từng dịch vụ, phạm vi quyền tối thiểu, lưu bí mật phía server. Không dùng
khóa cá nhân của Tri hay khóa của Angel Muse, để khi cần thu hồi thì chỉ thu hồi quyền
của LUMIEL mà không ảnh hưởng ai khác. MVP hôm nay mới khai báo và mock, chưa gọi API
thật. Mức quyền theo hành động: đọc trong phạm vi thì ALLOW; tạo nhánh, PR nháp,
Preview thì REVIEW mặc định, Tri có thể cấp quyền trước theo phạm vi rõ ràng; merge,
deploy production, migration, xóa, đổi DNS, đổi quyền thì luôn cần Tri phê duyệt riêng,
LUMIEL không bao giờ tự làm.

| Dịch vụ | LUMIEL làm được | Khóa cần có | Việc Tri duyệt |
| --- | --- | --- | --- |
| GitHub | Đọc code, issue, PR, CI của repo được chỉ định; tạo nhánh và PR nháp khi được cấp phạm vi | GitHub App riêng của LUMIEL hoặc token giới hạn đúng repo, lưu biến bí mật `LUMIEL_GITHUB_TOKEN` | Merge, đẩy thẳng main, xóa nhánh hoặc repo, đổi cài đặt và quyền |
| Cloudflare | Đọc trạng thái Pages và DNS; tạo bản Preview cách ly khi được cấp phạm vi | API token riêng giới hạn account, project lumiel999 và zone được chỉ định, biến `LUMIEL_CLOUDFLARE_API_TOKEN` | Deploy production, đổi DNS, đổi biến bí mật, xóa project hoặc zone |
| Supabase | Đọc schema, RLS, sức khỏe, cảnh báo; soạn migration nháp; đọc dữ liệu đúng bảng được cấp | Khóa riêng phía server của LUMIEL, biến `LUMIEL_SUPABASE_SERVICE_ROLE_KEY`, không dùng chung với ANGEL AI | Chạy migration production, đổi RLS và xác thực, xóa dữ liệu |
| Lovable | Đọc project, code, lịch sử; sửa bản nháp và tạo Preview khi được cấp phạm vi; khả năng API cần kiểm chứng khi nối thật | Khóa API hoặc OAuth riêng của LUMIEL nếu Lovable hỗ trợ, biến `LUMIEL_LOVABLE_API_KEY` | Publish production, đổi công khai hay riêng tư, xóa project |

Thứ tự nối thật đề xuất: GitHub chỉ đọc trước, rồi Cloudflare Preview, Supabase chỉ
đọc, Lovable sau cùng khi đã kiểm chứng khả năng API. Mỗi kết nối bật riêng, có nhật
ký kiểm toán và nút dừng khẩn cấp theo phạm vi như đặc tả FUN Connector V1.1.

## 6. Chưa xây, chưa làm

- Chưa push GitHub, chưa PR, chưa CI, chưa Preview, chưa deploy, production nguyên vẹn.
- Chưa có khóa API thật, chưa gọi Gemini thật, chưa chi đồng nào.
- Chưa xác thực quản trị cho endpoint Agent. Trước khi bật trên production bắt buộc thêm
  đăng nhập quản trị (Supabase JWT) và giới hạn tần suất, nếu không người lạ có thể gọi
  API làm tốn ngân sách. Vì vậy mặc định đang khóa bằng `AGENT_API_ENABLED`.
- Trí nhớ còn ở bộ nhớ tạm, tắt là mất. Chưa nối Supabase, chưa migration.
- Công cụ còn là dữ liệu tĩnh và soạn nháp. Chưa đọc dữ liệu thật từ Fun.Rich, chưa gửi
  tin thật, chưa đăng bài, chưa tặng quà, chưa chuyển tiền. Các việc đó vẫn qua các
  GATE riêng đã thống nhất.
- Chưa có giao diện quản trị cho Agent: xem lần chạy, duyệt yêu cầu, xem sổ chi tiêu.

## 7. Các giai đoạn tiếp theo

- **Giai đoạn A - hôm nay, xong ở local:** lõi Agent, mock provider, test đạt.
- **Giai đoạn B - Preview:** Tri phê duyệt đẩy nhánh, tạo PR nháp, CI, Cloudflare Preview
  cách ly, kiểm chứng thư mục `functions/` được đóng gói và endpoint health trả đúng.
  Thêm xác thực quản trị cho endpoint run.
- **Giai đoạn C - não thật, trần nhỏ:** Tri tạo khóa Gemini, đặt bí mật trên Cloudflare,
  chốt trần ngân sách nhỏ để thử nội bộ. LUMIEL lập kế hoạch và soạn nháp bằng model thật,
  vẫn chỉ đọc và soạn nháp, mọi việc nhạy cảm chờ duyệt.
- **Giai đoạn D - trí nhớ thật:** chạy migration Supabase theo SQL nháp sau khi review,
  thay bộ nhớ tạm, thêm giao diện xem lần chạy và duyệt yêu cầu trong admin.
- **Giai đoạn E - công cụ thật chỉ đọc:** nối dữ liệu Fun.Rich theo hợp đồng tích hợp đã
  thống nhất, nối kho kiến thức ANGEL AI qua API nội bộ có khóa riêng, bật kết nối
  GitHub và Supabase chỉ đọc. LUMIEL đọc và báo cáo, chưa ghi ra ngoài.
- **Giai đoạn F - hành động nhạy cảm có phê duyệt:** gửi tin, đăng bài, tặng quà chỉ thực
  thi sau khi con người duyệt từng việc, theo đúng GATE 3 và GATE 4 của FUN Connector.

## 8. Việc Tri cần làm khi sẵn sàng sang giai đoạn C

Không gửi khóa API qua chat, không dán khóa vào code hay tài liệu. Chỉ đặt khóa trực
tiếp trong trang quản trị Cloudflare.

Bước 1 - Tạo khóa Gemini:

1. Mở Google AI Studio tại aistudio.google.com, đăng nhập tài khoản Google của Tri.
2. Chọn mục Get API key, tạo khóa mới cho project của LUMIEL.
3. Sao chép khóa và giữ riêng, không gửi cho ai qua chat.

Bước 2 - Chốt trần ngân sách thử nghiệm:

- Đề xuất của mình: trần ngày 0,5 USD, trần tháng 10 USD cho giai đoạn thử nội bộ.
  Vượt trần hệ thống tự dừng, không phát sinh thêm. Tri có thể chọn số khác.
- Đồng thời đặt giới hạn chi tiêu phía Google nếu tài khoản có tùy chọn đó, để có hai
  lớp chặn độc lập.

Bước 3 - Đặt biến môi trường bí mật trên Cloudflare Pages (làm ở giai đoạn B hoặc C,
sau khi có Preview):

1. Mở Cloudflare Dashboard, vào Workers and Pages, chọn project lumiel999.
2. Vào Settings, mục Variables and Secrets.
3. Thêm biến bí mật `GEMINI_API_KEY` với giá trị khóa ở Bước 1, chọn loại Secret.
4. Thêm `AGENT_DAILY_BUDGET_USD` và `AGENT_MONTHLY_BUDGET_USD` theo trần Tri chốt.
5. Thêm `GEMINI_MODEL` nếu muốn chỉ định model, không bắt buộc.
6. Chỉ thêm `AGENT_API_ENABLED` bằng `true` khi đã có xác thực quản trị và Tri đồng ý bật.
7. Lưu rồi deploy lại bản Preview để biến có hiệu lực, kiểm tra endpoint health báo
   đúng chế độ gemini mà không lộ khóa.

## 9. Cách chạy thử local

Chạy test toàn bộ, gồm Agent Core:

```bash
cd ~/workspace/lumiel-connector-preview
npm run build
npm test
```

Chạy thử một lần chạy Agent bằng mock, không cần khóa, không tốn tiền:

```bash
cd ~/workspace/lumiel-connector-preview
npx tsx scripts/agent-demo.mts
```

Thử mục tiêu có gửi tin ra ngoài để thấy LUMIEL dừng chờ phê duyệt:

```bash
npx tsx scripts/agent-demo.mts "Gui tin gioi thieu"
```

Kết quả đúng là trạng thái `awaiting_approval`, bước soạn nháp hoàn thành, bước gửi
chưa thực thi, kèm nhật ký kiểm toán và một yêu cầu phê duyệt đang chờ.

## 10. Quyết định còn cần Tri

1. Phê duyệt đẩy nhánh tạo Preview cho Agent Core cùng đợt với FUN Connector GATE 1,
   hay chờ Angel GPT đối chiếu trước.
2. Chốt trần ngân sách API thử nghiệm, đề xuất ngày 0,5 USD và tháng 10 USD.
3. Tạo khóa Gemini và tự đặt bí mật trên Cloudflare theo hướng dẫn ở mục 8, khi tới
   giai đoạn C. Không gửi khóa qua chat.
4. Xác nhận thứ tự giai đoạn B đến F, đặc biệt việc thêm xác thực quản trị trước khi
   bật endpoint Agent ở bất kỳ môi trường công khai nào.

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
