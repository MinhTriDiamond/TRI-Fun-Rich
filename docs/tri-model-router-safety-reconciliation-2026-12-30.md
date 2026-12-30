# TRI Model Router Safety & Reconciliation Pack - 30/12/2026

Phạm vi: Private Preview, nhánh `feature/tri-brain-layer01`, PR nháp số 3.
Production `tri.fun.rich` giữ UI ONLY, không merge, không đổi env hoặc secret
production, không gọi provider trong vòng triển khai này, không tăng ngân sách.

## P0-01 - Giá và reservation

- Reservation dùng chi phí tối đa của lượt gọi: toàn bộ input có thể là
  cache-write, output dùng đủ trần và reasoning nằm trong trần output.
- OpenAI GPT-6 Luna: cache-write dùng giá tối đa đã công bố 0,25 USD mỗi
  triệu token khi usage không ghi TTL; cache-read và cache-write là tập con
  của input, không cộng trùng input thường.
- Gemini: candidates cộng thoughts là output; tool-use hoặc thành phần
  billable chưa phân loại làm usage chưa xác minh và giữ reservation.
- Muse Ember: reasoning là tập con của output; không có giá cache-write
  riêng được công bố tại thời điểm kiểm tra.
- Usage có token chưa phân loại, reasoning lớn hơn output, output bằng 0
  khi có nội dung, thiếu usage hoặc thiếu mã yêu cầu nhà cung cấp đều không
  quyết toán thấp hơn chi phí thật; reservation chuyển pending reconciliation.
- Nếu chi phí tính được vượt reservation, hệ thống giữ pending thay vì tự
  quyết toán vượt mức đã giữ.

Nguồn giá chính thức đã đối chiếu ngày 30/12/2026: Google AI Studio pricing,
OpenAI GPT-6 Luna model/pricing, Meta Model API pricing. Giá vẫn cần đối soát
hóa đơn thật trước pilot production.

## P0-02 - Cấp quyền bắt đầu upstream nguyên tử

`authorizeProviderStart()` trong Durable State kiểm tra trong một chuyển
trạng thái tuần tự: Emergency Stop, execution slot, reservation đúng người
dùng/provider/model/estimate, control version, budget version, budget
approval, approval ID và thời hạn, provider/model còn bật và được phê duyệt,
ngân sách provider và tổng trần. Pages gọi kiểm tra này ngay trước upstream
cho ANGEL AI và ba nguồn trả phí; danh tính nội bộ vẫn kiểm tra emergency,
slot và reservation nhưng không phụ thuộc toggle provider.

## P0-03 - Usage và đối soát

- Usage chưa xác minh hiển thị "Chưa xác minh", không hiển thị output 0 như
  số liệu đã xác nhận.
- Giao diện tách "Quyết toán nội bộ TRI" khỏi "Đối soát hóa đơn nhà cung cấp".
- Provider-reported usage vẫn ghi `pending-provider-billing` cho tới khi đối
  chiếu hóa đơn hoặc bảng usage chính thức.
- Reservation uncertain được giữ, không tự hoàn và không tự retry.

## P0-04 - Runtime verification

Cần xác minh sau deploy đúng SHA: Pages Preview deployment và environment,
Durable Worker version, AI Gateway authentication/BYOK/cache/log/retry/billing,
provider key alias, production commit/env/bindings không đổi. Không đọc hoặc
ghi giá trị secret.

## P1

- Follow-up affinity chỉ khi câu hiện tại là yêu cầu tiếp nối rõ ràng và
  không có tín hiệu chuyên biệt mạnh hơn; ngữ cảnh cũ không chọn nguồn.
- Identity deterministic thu hẹp: câu phân tích hoặc trích dẫn về việc quên
  danh tính không bị trả lời giới thiệu TRI.
- Finish reason thiếu hoặc chưa biết là `unknown`, phản hồi chưa hoàn chỉnh,
  không mặc định `stop`.
- Ước tính input tính identity guard hai lần, wrapper context/user và framing.
- Tắt một provider chỉ cô lập provider đó; phê duyệt gói và các nguồn còn
  lại vẫn hoạt động, kích hoạt lại không tự bật nguồn đã tắt.
- Continue là lượt mới, dùng model của phản hồi bị cắt, giữ nội dung cũ và
  đi lại toàn bộ authorize/reserve; reload không nhân bản message ID.

## Còn mở trước pilot production

- Gemini settlement cũ và nguyên nhân usage thiếu cần đối soát hóa đơn/usage.
- OpenAI Usage/Spend cần đối soát lại theo đúng project/key/thời gian.
- Meta billing limit cần xác minh là hard limit hay ngưỡng cảnh báo.
- ANGEL AI usage phía nhà cung cấp chưa đối soát đầy đủ.
- Owner Browser Acceptance, Runtime Safety Acceptance đầy đủ, Production
  Foundation, key production riêng, pilot scope và GATE production của Tri.
