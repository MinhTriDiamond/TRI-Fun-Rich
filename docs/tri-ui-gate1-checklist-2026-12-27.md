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
