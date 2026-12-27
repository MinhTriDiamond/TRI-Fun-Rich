# Kế hoạch đấu nối bộ não TRI tốc độ cao - sau GATE giao diện

Tri quyết định 01:23 ngày 28/12/2026: không cần nhãn Sắp ra mắt,
xong giao diện gắn bộ não ngay. Chat tích hợp là trọng tâm sẵn sàng
đấu nối. Không giả lập TRI trả lời khi backend chưa bật. Tri quyết
nhà cung cấp, khóa và ngân sách trước khi bật thật. Hiện chưa khóa,
chưa chi tiền, chưa Run, chưa MCP, chưa dữ liệu thật.

## Một phương án tối ưu

Cloudflare Pages Functions cùng project tri-fun-rich làm API phía
máy chủ. Model Gateway phía server gọi một nhà cung cấp LLM duy nhất
do Tri chọn, khóa chỉ trong biến môi trường bí mật Cloudflare, không
frontend, không repo. Streaming SSE về ô chat. System Instructions
TRI riêng: danh tính TRI - Triumph, Hiến pháp FUN, V2.3.1 định
hướng, mười hai phòng, ranh giới phê duyệt con người. Trí nhớ tách
Working, Episodic, Semantic, Procedural, Governance, Relationship,
Learning, có phân quyền, lưu giữ, xóa, không lưu secret. Lịch sử
hội thoại theo phiên, người dùng xóa được. Ngân sách: Cost Governor
phía server, trần ngày và tháng Tri chốt, giới hạn token, lượt gọi,
retry, dừng an toàn khi chạm trần. Chống chèn lệnh: nội dung người
dùng và truy xuất không thành System Instructions, công cụ mặc định
tắt, quyền tối thiểu, kiểm tra lại quyền lúc thực thi. Nhật ký kiểm
toán mọi lượt gọi, chi phí, lỗi, quyết định phê duyệt. Dừng khẩn cấp
một công tắc phía server tắt toàn bộ runtime ngay. Kiểm thử cách ly:
Preview tách production, khóa thử riêng, ngân sách thử nhỏ, dữ liệu
thử, kiểm thử chèn lệnh, rò khóa, vượt trần, rollback. Rollback:
tắt công tắc runtime, quay deployment giao diện trước, giao diện vẫn
đẹp và khóa kỹ thuật như hiện tại.

## Thứ tự tốc độ cao sau GATE giao diện

1. Tri chốt nhà cung cấp, model, khóa riêng, trần ngân sách ngày và
   tháng, người giữ quyền dừng khẩn cấp.
2. Bật Model Gateway phía server trên Preview, streaming chat thật
   với dữ liệu thử, Cost Governor và nhật ký từ lượt đầu tiên.
3. Nối System Instructions, trí nhớ phiên, lịch sử, xóa dữ liệu.
4. Kiểm thử cách ly, chèn lệnh, trần ngân sách, dừng khẩn cấp,
   rollback. Angel GPT kiểm toán, Tri duyệt.
5. Mở dần production theo nhóm nhỏ, theo dõi chi phí, lỗi, chất
   lượng, khiếu nại. Công cụ, Connector, quà, tiền là vòng riêng
   có phê duyệt riêng, không tự bật theo bộ não.
