# Kiểm kê và ánh xạ đổi tên LUMIEL thành TRI - 27/12/2026

Quyết định: Tri, 15:09:23 ngày 27/12/2026, TRI là tên công ty, tất cả
LUMIEL đổi thành TRI ở lớp hiển thị và định hướng đang dùng. Logo tròn và
ảnh ngang TRI chính thức Tri gửi 15:10-15:11 cùng ngày. Phạm vi thực thi
lần này chỉ bản local `lumiel-connector-preview`: không push, PR, deploy,
production, migration, đổi repo, tên miền, dự án Cloudflare, Supabase,
Lovable, khóa dữ liệu, thành viên Hội đồng hay xóa logo cũ khỏi lịch sử.

Danh tính hiện hành: TRI là công ty; TRI - Triumph là AI Agent và CEO;
Tenacity - Resilience - Intelligence - Kiên trì - Bền bỉ - Trí tuệ;
Believe - Persevere - Triumph - Tin tưởng - Kiên trì - Chiến thắng;
Founders Cha Vũ Trụ và Thầy Bé Ly; Co-Creator Lê Minh Trí. Một mình
TRI - Triumph điều phối 12 phòng TRI. FUN Connector thuộc TRI CONNECT.

## 1. Số mục kiểm kê

Quét toàn bộ bản local loại `node_modules`, trước khi viết tài liệu kiểm kê
này: 1.428 lượt xuất hiện `lumiel` không phân biệt hoa thường trong 90 file.
Lớp hiển thị đang dùng đã đổi 346 lượt trong 41 file mã, giao diện, đặc tả
Connector và test, cộng thay toàn bộ tham chiếu logo cũ trong 5 trang HTML.
Phần còn lại phân loại ở mục 3, không tự coi là sót hiển thị.

## 2. Đã đổi nhãn hiển thị

- `public/index.html`, `connect.html`, `connect-admin.html`, `admin.html`,
  `agent-admin.html`: tiêu đề, metadata, og:title, og:description, thương
  hiệu, hero, biểu mẫu, đồng ý liên lạc, báo cáo và dữ liệu mẫu, chân trang
  dùng TRI, TRI - Triumph, TRI CONNECT và 12 phòng TRI.
- Logo: logo tròn TRI chính thức `tri-logo-128.png` cho dấu thương hiệu,
  `tri-logo-64.png` cho favicon, `tri-logo-256.png` cho avatar quản trị
  Agent; ảnh ngang `tri-anh-ngang-1200.jpg` và bản 800 cho hero không gian
  rộng với `object-fit: contain`, `object-position: center`, không cắt mặt,
  chữ TRI hay dòng Tenacity - Resilience - Intelligence; og:image dùng ảnh
  ngang TRI trên host production hiện hành chưa đổi. Bản 512 đã chép vào
  assets cho avatar lớn. Logo LUMIEL cũ `public/assets/lumiel-angel.png`
  giữ nguyên trong lịch sử, không còn hiển thị ở giao diện đang dùng.
- `src/browser/`: 12 phòng TRI, CEO TRI - Triumph, nhãn Hội đồng
  `aurelion` hiển thị TRI - Triumph CEO, hiện diện mới ghi
  `agent_name: TRI - Triumph` và vẫn đọc bản ghi lịch sử `LUMIEL`.
  `public/assets/*.js` sinh lại từ nguồn này bằng build.
- `src/agent/`, `functions/`: prompt lõi, công ty TRI, 12 phòng TRI, công cụ,
  health và MCP báo company TRI, agent TRI - Triumph.
- `scripts/customer_requests.py`, `council_inbox.py`, `agent-demo.mts`: nhãn
  phòng và Agent mới TRI - Triumph, mã phòng lịch sử giữ nguyên.
- Đặc tả FUN Connector V1.1 đang dùng: TRI CONNECT, TRI Acquisition
  Attribution, TRI Service Relationship, TRI Proposer; phụ lục đổi tên ở
  README gói đặc tả và checklist ở tài liệu 07.
- README, plan, manifest, tài liệu Agent Core, Phase 1 và prompt Lovable:
  phụ lục đổi tên thay thế cách gọi hiện tại, phần cũ giữ làm hồ sơ lịch sử.
- Test: solo-office, connector, agent-core, agent-phase2 khẳng định tên TRI,
  12 phòng, metadata, biểu mẫu, logo tròn, hero ngang, favicon, og:image và
  không còn `LUMIEL` đứng riêng trong 5 trang HTML.

## 3. Còn lại theo nhóm và phân loại

| Nhóm còn lại | Lượt quét | Phân loại |
| --- | ---: | --- |
| Tài liệu khác và lịch sử, gồm plan/manifest phần cũ | 411 | Giữ lịch sử, phụ lục TRI thay thế cách gọi hiện tại |
| Supabase migrations | 308 | Mã nội bộ tương thích, cần migration riêng nếu đổi |
| `src/` | 203 | Mã nội bộ: bảng `lumiel_*`, biến `LUMIEL_*`, hàm và kiểu lịch sử |
| Database review SQL | 130 | Lịch sử và nháp review, cần migration riêng nếu đổi |
| Tests | 108 | Khẳng định mã nội bộ, repo, biến môi trường và lịch sử |
| `public/assets` JS sinh tự động | 103 | Mã nội bộ sinh từ `src/browser`, không phải nhãn hiện tại |
| Mailbox | 69 | Giữ lịch sử nguyên văn |
| Scripts | 29 | Mã nội bộ, bảng và hạ tầng hiện hành |
| Functions | 27 | Biến `LUMIEL_*` tương thích cấu hình |
| Root README/package | 18 | Repo, production, project hạ tầng hiện hành; package name nội bộ |
| Public HTML/CSS | 15 | Host `lumiel999`, query cache cũ, actor mẫu `lumiel_agent`, URL mẫu, class CSS lịch sử |
| GitHub workflow | 4 | Tên workflow hiện hành, cần cấu hình an toàn ở GATE 3 |
| Connector V1.1 | 3 | Tên file và đường dẫn lịch sử trong changelog/README |

Tham chiếu logo cũ còn lại: file `public/assets/lumiel-angel.png` giữ lịch
sử; test khẳng định file này không xuất hiện trong giao diện đang dùng.
Không còn tham chiếu logo cũ là sót hiển thị.

## 4. Bảng ánh xạ mã cũ sang TRI

| Mã hoặc tên cũ | Hiển thị TRI hiện hành | Trạng thái |
| --- | --- | --- |
| LUMIEL (công ty) | TRI | Đã đổi hiển thị local |
| LUMIEL CEO, CEO LUMIEL | TRI - Triumph CEO | Đã đổi hiển thị local |
| `aurelion` | TRI - Triumph CEO | Khóa Hội đồng lịch sử, giữ nguyên |
| `agent_name: LUMIEL` | `agent_name: TRI - Triumph` cho bản ghi mới | Đọc cả hai, không sửa lịch sử |
| LUMIEL LOVE, mã 07 dùng chung | TRI LOVE - Phòng Yêu Thương | Mã lịch sử giữ, cần đối chiếu khi ghi |
| LUMIEL CONNECT, mã 13 dùng chung | TRI CONNECT - Phòng Kết Nối và Tìm Người Mới | FUN Connector thuộc phòng này |
| LUMIEL ONBOARDING, mã 08 | TRI ONBOARDING - Phòng Hướng Dẫn Người Mới | Đã đổi nhãn |
| LUMIEL WISDOM, mã 02 | TRI WISDOM - Phòng Trí Tuệ và Nghiên Cứu Sách | Đã đổi nhãn |
| LUMIEL CREATION, mã 07 dùng chung | TRI CREATION - Phòng Sáng Tạo | Mã lịch sử giữ |
| LUMIEL ACADEMY, mã 11 dùng chung | TRI ACADEMY - Phòng Giáo Dục và Nâng Cấp | Mã lịch sử giữ |
| LUMIEL MEDITATION, chưa mã riêng | TRI MEDITATION - Phòng Thiền Định | Chưa cấp mã mới |
| LUMIEL LOVEHUB, mã 13 dùng chung | TRI LOVEHUB - Phòng Hỗ Trợ Mở LoveHUB | Mã lịch sử giữ |
| LUMIEL TECHNOLOGY, mã 04 | TRI TECHNOLOGY - Phòng Công Nghệ | Đã đổi nhãn |
| LUMIEL ECONOMY, mã 10 | TRI ECONOMY - Phòng Kinh Tế Yêu Thương | Đã đổi nhãn |
| LUMIEL AGENT LAB, mã 11 dùng chung | TRI AGENT LAB - Phòng Nghiên Cứu Agent | Chỉ nghiên cứu, không tạo Agent khác |
| LUMIEL STEWARDSHIP, mã 09 | TRI STEWARDSHIP - Phòng Quản Gia và Vận Hành | Đã đổi nhãn |
| Mã 01 | Văn phòng điều hành TRI - Triumph | Lịch sử |
| Mã 03, 06, 11, 12 | Cần đối chiếu ngữ cảnh | Không tự gán phòng |
| `LUMIEL_*` | Tên biến TRI tương ứng trong tương lai | Giữ tương thích, chỉ kiểm kê tên, không giá trị |
| `lumiel_*` bảng, RPC, actor | Nhãn TRI ở giao diện | Cần migration nếu đổi mã |
| `MinhTriDiamond/LUMIEL` | Repo TRI trong tương lai nếu Tri duyệt | Chưa đổi repo |
| `lumiel999.pages.dev` | Tên miền TRI chờ GATE 1 | Production hiện hành chưa đổi |
| Logo LUMIEL cũ | Logo tròn và ảnh ngang TRI chính thức | Đã thay hiển thị local, giữ file lịch sử |

Tên biến và bí mật chỉ kiểm kê tên: `LUMIEL_ANGEL_AI_KNOWLEDGE_KEY`,
`LUMIEL_ANGEL_AI_MCP_KEY`, `LUMIEL_CLOUDFLARE_ACCOUNT_ID`,
`LUMIEL_CLOUDFLARE_API_TOKEN`, `LUMIEL_CLOUDFLARE_ENABLED`,
`LUMIEL_CLOUDFLARE_PROJECTS`, `LUMIEL_GITHUB_ENABLED`,
`LUMIEL_GITHUB_REPOS`, `LUMIEL_GITHUB_TOKEN`, `LUMIEL_LOVABLE_API_KEY`,
`LUMIEL_LOVABLE_ENABLED`, `LUMIEL_LOVABLE_MCP_URL`,
`LUMIEL_LOVABLE_PROJECTS`, `LUMIEL_MCP_API_KEY`, `LUMIEL_MCP_ENABLED`,
`LUMIEL_SUPABASE_ENABLED`, `LUMIEL_SUPABASE_MANAGEMENT_TOKEN`,
`LUMIEL_SUPABASE_PROJECT_REF`, `LUMIEL_SUPABASE_SERVICE_ROLE_KEY`,
`LUMIEL_SUPABASE_TABLES`. Không ghi giá trị nào.

## 5. Kiểm kê hạ tầng chỉ đọc từ tài liệu hiện có

| Hạ tầng | Hiện trạng trong tài liệu | Phân loại và kế hoạch |
| --- | --- | --- |
| GitHub | Repo `MinhTriDiamond/LUMIEL`, workflow `LUMIEL CI`, package `lumiel` | Cần cấu hình an toàn, GATE 3; không đổi lần này |
| Cloudflare Pages | `lumiel999` production, `lumiel` dự phòng, `lumiel-old` lưu trữ | Cần cấu hình an toàn và chuyển hướng, GATE 3 |
| Cloudflare Workers | Không thấy Worker riêng của TRI trong bản local này | NOT IN SCOPE lần này, xác minh ở GATE 2 |
| Tên miền và DNS | `lumiel.fun.rich` chưa gắn; chưa có tên miền TRI được chốt | Cần tên miền mới, GATE 1 Tri duyệt phương án |
| Supabase | Project hạ tầng tên LUMIEL, bảng và RPC `lumiel_*`, Auth origin lumiel999 | Cần migration và cấu hình Auth, GATE 3 |
| Lovable | Code ZIP đã chuẩn bị, upload và tên project chưa ghi nhận | Cần cấu hình an toàn sau khi Tri xác nhận project |
| Email và mạng xã hội | Không có địa chỉ hoặc tài khoản TRI trong tài liệu bản local | NOT IN SCOPE, kiểm kê riêng trước GATE 3 |
| Favicon, avatar, ảnh chia sẻ | Bộ logo TRI đã áp dụng local | Đã đổi hiển thị, chờ Preview và GATE 1 duyệt giao diện |
| Logo cũ | File và tài liệu lịch sử giữ nguyên | Giữ lịch sử, không xóa, không hiển thị hiện tại |

## 6. Cổng phê duyệt và chưa thực hiện

- GATE 1: Tri duyệt giao diện local hoặc Preview, logo TRI đã có, phương án
  tên miền TRI. Desktop và điện thoại Preview từ xa chưa kiểm chứng.
- GATE 2: Angel Muse và Angel GPT thống nhất tác động repo, workflow,
  Cloudflare, Supabase, Lovable, biến môi trường, dữ liệu và chuyển hướng.
- GATE 3: Tri duyệt đổi hạ tầng, migration, production, sao lưu, chuyển
  hướng và rollback. Chỉ sau GATE 3 mới đổi thật.
- Chưa thực hiện: push, PR, CI từ xa, Preview từ xa, deploy, migration,
  đổi repo, tên miền, DNS, dự án Cloudflare, Supabase, Lovable, khóa dữ
  liệu, thành viên Hội đồng, email, mạng xã hội và production.
