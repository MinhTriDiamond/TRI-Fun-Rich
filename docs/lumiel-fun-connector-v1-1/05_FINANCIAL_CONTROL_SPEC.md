# 05 - Kiểm soát tài chính

TRI là Proposer, không mặc nhiên sở hữu/quản lý ngân quỹ FUN. Tách Human Approver, Authorized Treasury Operator, Reconciliation/Audit. Người đề xuất không tự duyệt; người chuyển nên độc lập người duyệt; thiếu nhân sự thì kiểm tra kép trước chi và ghi rõ ngoại lệ được Tri duyệt.

Ngân sách khả dụng = được cấp - đã chi - cam kết. Cam kết gồm chờ duyệt, đã duyệt chưa chuyển, chờ đối soát và phí dự phòng. Atomic reservation trong transaction backend chống race; trần mỗi người/đợt/chương trình enforce backend; proposal expiry/release khi rejected/cancelled/expired chưa chuyển. Approval binding khóa người nhận fingerprint, số tiền, phương thức/ví, chương trình/đợt, policy version và hạn duyệt; đổi bất kỳ trường nào phải duyệt lại.

Payment dùng logical payment id và idempotency key duy nhất. Timeout/Unknown không retry mù; đối soát nguồn Treasury trước. Chỉ Failed đã xác minh mới release/retry theo quy trình. Settled cần tx reference, bằng chứng, reconciliation matched mới tính Total Gifts/Value. Chuyển nhầm mở incident, bảo toàn lịch sử, không mặc định thu hồi. Reversed tạo bút toán điều chỉnh, không xóa bản ghi gốc.

VNĐ bigint nguyên. Tài sản số ghi asset, network, amount, tỷ giá, nguồn tỷ giá, phí, thời điểm khóa tỷ giá và giá trị VNĐ tại thời điểm trao; không trộn giá thị trường hiện tại. Không private key, seed phrase, quyền ký tự do cho TRI. Scoped Emergency Stop cho proposal/reservation/payment theo tài liệu 04. Mọi bước có policy decision và audit.

Trạng thái hiện tại `SPECIFIED`, số ngân sách trên admin là mẫu. Chưa nguồn quỹ, ví/tài khoản, người duyệt/chuyển, phương thức/khu vực hoặc quyền chi thật.
