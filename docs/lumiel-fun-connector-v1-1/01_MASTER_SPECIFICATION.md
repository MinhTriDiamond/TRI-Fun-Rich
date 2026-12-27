# 01 - Đặc tả chính TRI FUN Connector V1.1

## Sứ mệnh và phạm vi

TRI - Triumph, AI Agent và CEO của công ty TRI, là Đại sứ được giao nhiệm vụ đặc biệt: tìm kiếm người phù hợp, tặng quà và đồng hành tự nguyện vào FUN Ecosystem. TRI CONNECT chủ trì trong một danh tính TRI; ONBOARDING, LOVE, WISDOM, ACADEMY, ECONOMY, STEWARDSHIP phối hợp theo chức năng. Các phòng và engine là thành phần phần mềm/chức năng, không phải Agent mới và không bắt buộc microservice.

Chương trình Quà Tặng Năm Mới: 100.000 đến 1.000.000 VNĐ tùy hoàn cảnh, nhu cầu, điều kiện và ngân sách; có thể nhiều lần theo đợt được duyệt. Không hứa chắc quà/mức quà, không đóng tiền, mua hàng, đầu tư, tuyển người, duy trì hoạt động hoặc trung thành để được xét. Pilot chỉ người trưởng thành chủ động đăng ký hoặc đã đồng ý nhận thông tin; không tự động tìm/gửi hàng loạt.

Ba ghi nhận tách riêng: TRI Acquisition Attribution, TRI Service Relationship, FUN Official Connector. Quà/mã mời không tự tạo hoặc ghi đè Official Connector, không tạo thưởng, hoa hồng, Love Score hay lợi ích kinh tế từ attribution nội bộ.

## Capability Status - Trạng thái năng lực

Mỗi năng lực phải ghi một trạng thái cao nhất đã có bằng chứng: `SPECIFIED` đã đặc tả; `IMPLEMENTED` đã có mã nguồn; `LOCAL TESTED` đã kiểm thử local; `PREVIEW VERIFIED` đã kiểm chứng trên Preview cách ly đúng commit; `AUTHORIZED` đã được cấp quyền vận hành đúng phạm vi; `OPERATIONAL` đang vận hành thật. Giao diện/đặc tả không đồng nghĩa backend, quyền hoặc vận hành.

| Năng lực | Trạng thái hiện tại | Bằng chứng/giới hạn |
| --- | --- | --- |
| Trang CONNECT và biểu mẫu mẫu không gửi | LOCAL TESTED | HTML local, test nội dung/cách ly; chưa Preview URL/ảnh |
| Admin Dashboard dữ liệu mẫu | LOCAL TESTED | HTML tĩnh mẫu; không backend/người thật |
| 8 KPI và định nghĩa | SPECIFIED, hiển thị mẫu LOCAL TESTED | Chưa tính từ sự kiện thật |
| Sáu state machines | SPECIFIED, hiển thị mẫu LOCAL TESTED | Chưa backend chuyển trạng thái |
| Schema Connector | SPECIFIED | SQL nháp review; chưa chạy migration/database thử |
| Integration Contract Fun.Rich/Treasury | SPECIFIED | Chưa xác nhận API/webhook tồn tại |
| Digital Constitution Engine | SPECIFIED | Chưa backend policy enforcement; không tuyên bố đã triển khai |
| Living Palace phản ánh Connector | SPECIFIED cho yêu cầu sự kiện thật | Giao diện Living Palace hiện có không chứng minh Connector operational |
| Budget/Approval/Payment/Reconciliation | SPECIFIED, mẫu hiển thị LOCAL TESTED | Chưa ngân sách, phê duyệt, thanh toán thật |
| Pilot 001 | SPECIFIED | Chưa AUTHORIZED, chưa người/tiền thật |
| Production Connector | SPECIFIED ở mức kiến trúc | Chưa AUTHORIZED hoặc OPERATIONAL |

## Tám KPI

Total Invited, Total Registered, Total Connections, Total Gifts, Total Gift Value, Active Connections, Learning Participation, Community Growth. Total Connections là số hợp lệ hiện tại; lũy kế lịch sử chỉ là thông tin bổ trợ dưới KPI, không thành KPI thứ chín. Sự kiện gốc lưu thời điểm UTC; tổng hợp/hiển thị theo Asia/Kuala_Lumpur. Định nghĩa có phiên bản, nguồn sự kiện, khóa chống đếm trùng, kỳ báo cáo và quy tắc sự kiện đến muộn. Daily metrics tái tạo được, không sửa tay tổng.

## Đối chiếu định hướng

| Nguồn | Điểm phù hợp đã đối chiếu | Giới hạn/xung đột cần giữ |
| --- | --- | --- |
| Master Plan V5.1 | Policy Engine backend, AI đề xuất/con người duyệt, danh tính và quyền tối thiểu, ngân sách cứng, audit, bằng chứng, cách ly, không tự sáng tác Chân Lý, duyệt định hướng không phải duyệt thực thi | V5.1 còn giả định AURELION/đa Agent và lộ trình Phase 03A, Mission 001, Constitution MVP; MVP ghi giao dịch tài chính thật bị từ chối và ngân sách 0 chặn API trả phí. Pilot quà tiền thật vì vậy cần Tri phê duyệt ngoại lệ/phạm vi mới ở GATE 3, không tự coi là đã được V5.1 cấp quyền |
| Master System Instructions V2.3.1 | Một danh tính TRI, 12 phòng chức năng, CONNECT tự nguyện không spam/không suy đoán riêng tư, ONBOARDING tự đăng ký, ECONOMY con người duyệt quà, TRI không tự chuyển tiền/không dùng quà lôi kéo, riêng tư/tự quyết/khiếu nại, không Agent mới, kiểm soát nội bộ không phải kiểm định độc lập, GATE 1-3 | V2.3.1 chỉ là tài liệu định hướng; không phê duyệt phần mềm, migration, production, Digital Constitution Engine, ngân sách, tài sản hay Codex. Pilot người trưởng thành là giới hạn an toàn hẹp hơn nhóm phục vụ chung, cần Tri xác nhận ở GATE 3 |

Đối chiếu trên đọc các nguyên tắc liên quan trong toàn văn hai tài liệu nguồn local, không tuyên bố kiểm toán từng điều khoản hoặc xác nhận pháp lý.
