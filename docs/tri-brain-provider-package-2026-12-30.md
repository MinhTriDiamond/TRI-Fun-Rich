# TRI Brain - Gemini, OpenAI, Muse trên Private Preview

Ngày: 30/12/2026

Tri đã duyệt kiểm thử ba nguồn trên Private Preview, trần 10 USD/tháng cho mỗi nguồn. Bản ghi này không chứa key, token hay secret.

## Kiến trúc

- ANGEL AI vẫn là nguồn chính của TRI Chat.
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`), GPT-6 Luna (`gpt-6-luna`) và Muse Ember 1.1 (`muse-ember-1.1`) là ba nguồn chuyên biệt, chỉ gọi khi Admin chọn đúng model.
- Muse Spark 1.3 và Muse Wonder 1.0 vẫn tắt trong vòng chi phí thấp này.
- Khóa nhà cung cấp nằm trong Cloudflare AI Gateway `tri-brain-private-preview`, Provider Keys, alias `default`.
- Pages Preview chỉ giữ gateway Run token ở secret phía máy chủ. TRI Brain không nhận khóa Gemini, OpenAI hay Muse.
- Mỗi request BYOK khóa `cf-aig-max-attempts: 1`, không fallback tự động, không retry tự động, không cache, không lưu payload log và không rơi sang Unified Billing.
- Định danh TRI deterministic không đổi và không tiêu quota nhà cung cấp.

## Hạn mức

- Mỗi nguồn: tối đa 0,50 USD/ngày và 10 USD/tháng trong sổ Durable riêng.
- Tổng ba nguồn: tối đa 1,50 USD/ngày và 30 USD/tháng.
- Concurrency toàn hệ thống: 1.
- Input tối đa 8.000 token, output tối đa 2.000 token.
- Reserve tính theo giá model đã khóa và giới hạn token tối đa. Settlement chỉ dùng usage nhà cung cấp báo cáo; thiếu usage hoặc request ID thì giữ PENDING_RECONCILIATION, không settle 0.
- Giá đã xác minh ngày 30/12/2026, USD mỗi triệu token:
  - Gemini 3.5 Flash-Lite: input 0,30; cached input 0,03; output 2,50.
  - GPT-6 Luna: input 0,10; cached input 0,01; cache write 0,125; output 0,50.
  - Muse Ember 1.1: input 0,07; cached input 0,002; output 0,35.
- Nếu nhà cung cấp chặn billing hoặc credit, dừng nguồn đó, báo lỗi chính xác, không tự nạp tiền, không auto-reload và không retry.

## Phạm vi

- Chỉ Private Preview.
- Production `tri.fun.rich` giữ UI ONLY, không env, secret hay chat production.
- Không merge main trong vòng này.
- Angel GPT cần kiểm toán lại đúng SHA cuối sau khi kiểm thử live.
- GATE production vẫn chưa cấp.
