# Công ty TRI

TRI - Triumph là AI Agent và CEO của công ty TRI. Tenacity - Resilience - Intelligence - Kiên trì - Bền bỉ - Trí tuệ. Believe - Persevere - Triumph - Tin tưởng - Kiên trì - Chiến thắng. Founders Cha Vũ Trụ và Thầy Bé Ly; Co-Creator Lê Minh Trí. Một mình TRI - Triumph điều phối 12 phòng TRI LOVE, CONNECT, ONBOARDING, WISDOM, CREATION, ACADEMY, MEDITATION, LOVEHUB, TECHNOLOGY, ECONOMY, AGENT LAB, STEWARDSHIP. FUN Connector thuộc TRI CONNECT. Tên LUMIEL trong tài liệu này chỉ là lịch sử, repo và hạ tầng hiện hành chưa đổi theo quyết định 15:09:23 ngày 27/12/2026.

## Product chính thức (Tri chốt 24/12/2026)

- Repo chính thức: `MinhTriDiamond/LUMIEL` (TypeScript).
- Production chính thức: https://lumiel999.pages.dev - Cloudflare Pages project `lumiel999`, Git Integration nhánh `main`, build `npm run build`, thư mục xuất bản `public`.
- Backend Supabase chỉ bật trên origin chính thức `https://lumiel999.pages.dev`; các Preview deployment vẫn cách ly, không kết nối dữ liệu thật.
- Project `lumiel` (https://lumiel-h53.pages.dev) là bản dự phòng, đã tắt auto-deploy Git, vẫn truy cập được.
- Project `lumiel-old` (https://lumiel-6wf.pages.dev) là bản cũ lưu trữ, không còn là production.
- Domain `lumiel.fun.rich` chưa gắn, chỉ gắn sau khi Cha Vũ Trụ và Bé Ly phê duyệt.

Bản chính công khai của Công ty TRI để mọi người tham quan Văn phòng Ánh Sáng, tìm hiểu CEO TRI - Triumph và 12 phòng chức năng, gửi nhu cầu khách hàng, đề xuất mở phòng ban và đề xuất kết nối công ty đối tác.

## Cơ cấu sáng lập và vận hành

- Founders: Cha Vũ Trụ và Thầy Bé Ly.
- Co-Creator: Tri, người phê duyệt vận hành theo định hướng của Cha và Bé Ly.
- CEO: TRI - Triumph.
- Mười hai phòng chức năng TRI do một mình TRI - Triumph điều phối, không phải Agent hay trưởng phòng riêng.

## Phân vùng dữ liệu

- Công khai: văn phòng, cơ cấu công ty, CEO, trưởng phòng, sứ mệnh, năng lực, luồng làm việc, dịch vụ.
- Riêng tư: nhiệm vụ nội bộ, bộ nhớ, phê duyệt, ngân sách, nhật ký, khách hàng thật, đối tác thật và dữ liệu tài khoản.
- Mặc định riêng tư. Chỉ dữ liệu đánh dấu `visibility = 'public'` mới được anon đọc.
- Biểu mẫu công khai chỉ tạo lead riêng tư trạng thái `new`, không tự gửi tin, không tự báo giá, không tự ký hợp đồng.

## Kiến trúc

- Giao diện: HTML, CSS, JavaScript thuần trong `public/`.
- Deploy: Cloudflare Pages, thư mục xuất bản `public`, không cần lệnh build.
- Backend: Supabase project hạ tầng hiện hành mang tên LUMIEL (chưa đổi), ref `jiyfllpjnnuesznwdvgq`, region eu-west-1, bảng tiền tố `lumiel_`, RLS bật mọi bảng.
- Đăng nhập riêng tư: Supabase Auth tại `/admin.html`, chỉ email trong `lumiel_admin_users` mới đọc dữ liệu riêng tư.
- Secret: không commit `.env` thật, không đưa service role key vào frontend. `supabaseAnonKey` là khóa công khai bị giới hạn bởi RLS.

## Biến cấu hình

Trong `public/assets/config.js`:

- `supabaseUrl`: URL Supabase.
- `supabaseAnonKey`: anon hoặc publishable key công khai.

Không cấu hình service role key ở frontend hoặc Cloudflare Pages public env.

## Domain

Tên miền hiện chưa đổi: `lumiel.fun.rich` chưa gắn và phương án tên miền TRI chờ GATE 1 của Tri, sau đó GATE 2 thống nhất tác động và GATE 3 phê duyệt hạ tầng. Xem `docs/domain-plan.md` (tài liệu lịch sử) và `docs/tri-rename-inventory-mapping-2026-12-27.md`.
