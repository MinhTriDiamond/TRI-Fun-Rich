# TRI Brain Private Preview Setup - Bằng chứng 28/12/2026

Tri phê duyệt lúc 11:15 ngày 28/12/2026: kiểm tra chi phí trước, ngân sách mô hình 0 USD. Chỉ tài nguyên 0 USD trong hạn mức được phép; tài nguyên trả phí dừng và báo Tri. Không khóa mô hình, không chi AI, không dữ liệu thật, không merge, production tri.fun.rich giữ UI ONLY, Agent Run, MCP, Connector, gửi tin, quà và tài chính khóa.

## Kiểm tra chi phí và tài khoản

- Cloudflare token đang lưu active; tài khoản Leminhtri.diamond@gmail.com's Account.
- API subscriptions trả 403 vì token thiếu Billing Read, nên chưa xác minh trực tiếp plan trả phí qua API. Không nâng gói, mua seat hay bật tính năng trả phí.
- Tài liệu Cloudflare chính thức kiểm tra 28/12/2026: Workers Free có Durable Objects SQLite 100.000 requests/ngày, 13.000 GB-s/ngày, vượt hạn mức thì lỗi tới 00:00 UTC thay vì tự tính tiền; AI Gateway tính năng lõi miễn phí mọi plan, Unified Billing có phí credit nên tắt; Zero Trust Free tối đa 50 users, Tri đã kích hoạt Free ngày 27/12/2026; Pages Preview hiện hữu.
- Pages project tri-fun-rich: production f94beb5a commit 4c441fd không đổi; Preview mới nhất trước vòng này b1a41687 commit f19044a success; deployment_configs preview và production chưa có env var, Durable Object hay KV binding.
- Trước vòng này: Durable Object namespaces 0, Access applications 0, Access identity providers 0, AI Gateways 0. KV namespaces và Access organization không đọc được bằng token hiện tại.

## Khắc phục điều kiện Angel GPT

1. Fallback khóa cứng pilot ở validate, router, endpoint và giao diện; vai trò fallback đang bật bị từ chối.
2. Admin approval là bản ghi bền vững trong Durable State: scope, subject và email từ Access JWT, environment, config hoặc budget version, caps, provider, model, System Instructions version và SHA-256 khi áp dụng, hạn dùng, dùng một lần. Không còn approvedBy cố định.
3. Emergency Stop bắt buộc boolean; JSON lỗi hoặc thiếu stopped không mở lại. Resume cần xác nhận riêng và approval record emergency-resume đúng danh tính, environment, hạn dùng, dùng một lần.
4. Checkpoint store và secret bắt buộc. Chat kiểm tra checkpoint hiện hữu trước thực thi, ghi audit và checkpoint trước provider, audit hoặc checkpoint lỗi thì từ chối lượt gọi. Admin thay đổi cũng ghi audit và checkpoint.
5. System Instructions approval là bản ghi JSON phía máy chủ gắn approval ID, approver subject/email, environment, provider, model, version, SHA-256, ngân sách ngày/tháng và hạn dùng; boolean phê duyệt cũ đã loại bỏ.
6. Reserve theo toàn bộ hạn mức tối đa pilot 8.000 input token và 2.000 output token, không theo ước lượng tokenizer thấp hơn.
7. Durable restart, disconnect, concurrency và settlement có test riêng: một execution toàn hệ thống, reservation giữ qua restart, provider-sent uncertain không tự giải phóng, reconcile quyết toán, storage disconnect fail closed và không tạo reservation ma.
8. Checkpoint là Durable Object class và namespace riêng, khác authority ngân sách/audit/idempotency/emergency.

## Kiểm chứng mã

- npm run build đạt gồm typecheck.
- npm test toàn bộ đạt, gồm brain-private-preview.mts mới.
- Worker tri-brain-state-preview chỉ chứa hai SQLite Durable Object classes, không route công khai, ngân sách biến môi trường 0 USD.

## Hạ tầng và nghiệm thu

Cập nhật sau khi tạo tài nguyên 0 USD, bind Pages Preview, cấu hình Access và AI Gateway, rồi kiểm thử Fake Provider trên Private Preview thật. Rollback là gỡ binding và env Preview, tắt Access app nếu cần, giữ production UI ONLY; không xóa lịch sử audit hay namespace khi chưa có phê duyệt riêng.
