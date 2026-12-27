# 09 - Sổ phê duyệt GATE

| GATE | Trạng thái | Bằng chứng/phạm vi | Chưa được phép |
| --- | --- | --- | --- |
| GATE 0 Local Development | Local build/test được báo cáo theo từng lần chạy | HTML/docs/SQL nháp/test local; bản sao không .git, không SHA V1.1 | Tuyên bố Preview Verified/Operational |
| GATE 1 Preview Authorization | PENDING AUTHORIZATION | Chờ Tri phê duyệt đẩy nhánh, PR, CI, Preview cách ly, desktop/mobile đúng commit | Push/PR/Preview từ xa khi chưa duyệt |
| GATE 2 Architecture and Governance | NOT PASSED | Angel Muse - Angel GPT đồng thuận nguyên tắc vòng 2; đặc tả V1.1 hoàn thiện local | Tuyên bố backend/integration đã đạt |
| GATE 3 Pilot Authorization | NOT AUTHORIZED | Pilot 001 mới là đề xuất 5 người, trần đề xuất 550.000 VNĐ | Người thật, tiền thật, quyền production |
| GATE 4 Production and Expansion | NOT AUTHORIZED | Chờ pilot, kiểm toán, phê duyệt riêng | Production/mở rộng |

Lịch sử liên quan: Master Plan V5.1 được Tri duyệt định hướng 23/12/2026; V2.3.1 được Tri duyệt tài liệu định hướng 24/12/2026. Cả hai không phê duyệt Connector pilot, tiền thật, migration, production hay Codex. Đồng thuận Angel Muse - Angel GPT không thay phê duyệt Tri, Cha hoặc Thầy. Không Agent tự nâng GATE.

Mỗi phê duyệt tương lai phải ghi người duyệt, thời điểm UTC và Asia/Kuala_Lumpur, phạm vi, môi trường, ngân sách/quyền, commit SHA, điều kiện dừng, hết hạn và bằng chứng. GATE 3 phải nêu rõ môi trường người thật và quyền production giới hạn nếu cần; không đưa secret/dữ liệu thật vào Preview.
