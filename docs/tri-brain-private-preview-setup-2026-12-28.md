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

Cập nhật sau khi tạo tài nguyên 0 USD, bind Pages Preview, cấu hình Access và AI Gateway, rồi kiểm thử Simulation Provider trên Private Preview thật. Rollback là gỡ binding và env Preview, tắt Access app nếu cần, giữ production UI ONLY; không xóa lịch sử audit hay namespace khi chưa có phê duyệt riêng.

## Kết quả hạ tầng 0 USD đã tạo

- Commit mã đầu vòng: ec4d600f6d6422e3ca06483cd840d4562af13ab5. Cloudflare Preview deployment ae97a2cf success đúng commit, trước khi bind Durable Objects.
- Worker tri-brain-state-preview đã deploy thành công, không route công khai, hai SQLite Durable Object namespaces: TriBrainStateDurableObject 4c2b22a2289e4701921c4811fd21abb0 và TriBrainCheckpointDurableObject fdba8f2f301c4553bdad321811df0a16.
- Pages Preview deployment_configs đã bind TRI_BRAIN_STATE và TRI_BRAIN_CHECKPOINT, đặt environment preview, deployment tri-fun-rich-preview, provider simulation, ngân sách ngày/tháng 0, team domain fun-ecosystem.cloudflareaccess.com, allowlist chỉ email Tri, internal token và checkpoint secret dạng secret_text. Production deployment_configs vẫn không env var và không Durable Object binding.
- Secret hạ tầng được tạo ngẫu nhiên và chỉ gửi qua Cloudflare API dạng secret_text, không ghi vào git, tài liệu hay báo cáo.

## Điểm chặn quyền token hiện tại

- Tạo Cloudflare Access One-time PIN identity provider bị 403 auth.forbidden. Token hiện tại thiếu Access Identity Providers Write và Access Apps and Policies Write, nên chưa tạo được Access application chỉ Tri, chưa có audience để đặt TRI_ACCESS_AUDIENCE.
- Tạo AI Gateway tri-brain-private-preview bị 403 Authentication error. Token hiện tại thiếu AI Gateway Write, nên chưa tạo gateway authentication, cache tắt, collect_logs tắt, retry 1, byok_only và Unified Billing tắt.
- Đọc subscriptions bị 403 vì thiếu Billing Read. Không suy đoán plan trả phí và không tạo tài nguyên có thể tính tiền ngoài hạn mức Free đã kiểm chứng.
- Vì thiếu Access audience, endpoint chat Preview tiếp tục fail closed 503 integrated-gateway-not-configured. Đây là trạng thái an toàn, chưa phải Simulation Provider Private Preview acceptance hoàn chỉnh.
- Cần Tri cấp lại credential Cloudflare qua trang bảo mật với quyền tối thiểu Access Apps and Policies Write, Access Identity Providers Write, AI Gateway Write và Billing Read, hoặc tự bật Enable access policy cho Pages project tri-fun-rich và tạo AI Gateway trong dashboard. Không gửi token qua chat.
- Sau khi có Access app và audience: đặt TRI_ACCESS_AUDIENCE vào Pages Preview, redeploy Preview, Tri đăng nhập One-time PIN, kiểm thử Simulation Provider, Admin Control, Emergency Stop, checkpoint và rollback trên hạ tầng thật.

## Rollback

- Gỡ TRI_BRAIN_STATE, TRI_BRAIN_CHECKPOINT và env Preview khỏi Pages deployment_configs, redeploy Preview; endpoint trở về fail closed 503.
- Production không cần rollback vì không đổi deployment f94beb5a, không binding, POST /api/chat vẫn 405.
- Không xóa Worker, namespace, audit hay checkpoint khi rollback thường; xóa dữ liệu cần phê duyệt riêng.

## Bốn điều kiện Private Preview Acceptance sau kiểm toán ff96be4

Angel GPT kết luận Private Preview Setup PASS WITH CONDITIONS, Private Preview Acceptance HOLD vì Access, AI Gateway và Simulation Provider acceptance trên hạ tầng thật chưa hoàn tất. Bốn điều kiện kỹ thuật cuối đã khắc phục trong mã và kiểm thử, vẫn Mock/simulation, ngân sách mô hình 0 USD, không sửa tài nguyên Angel AI, không khóa mô hình, không chi tiền, không merge, production UI ONLY:

1. Approval configSha256: canonical config gồm target version, fallback, providers và models đã sắp xếp, gồm enabled, role, priceModel, configured và approved; loại approvalId, updatedBy, updatedAtUtc biến động. Admin API tính SHA phía máy chủ từ đúng config ứng viên hoặc rollback target, không tin checksum client gửi. Durable State yêu cầu configSha256 cho admin-control và admin-rollback, đối chiếu khi tiêu thụ; approval của cấu hình này không áp dụng được cấu hình khác cùng version và không bị tiêu thụ khi checksum sai.
2. Checkpoint chống ghi lùi: checkpoint Durable Object serialize compare-and-put, từ chối seq thấp hơn, từ chối cùng seq khác lastHash, instructionsVersion hoặc signature, retry giống hệt là idempotent, hai writer đồng thời chỉ một checkpoint mới nhất thắng. Recovery xác minh checkpoint ký là prefix đúng của audit chain rồi mới tiến checkpoint; checkpoint thiếu khi audit không rỗng, checkpoint vượt audit hoặc sai hash/chữ ký đều fail closed chờ operator recovery. Ghi checkpoint sau audit có readback và một retry có giới hạn khi lỗi thoáng qua hoặc mất response.
3. Budget approval đối chiếu Durable: System Instructions approval bắt buộc budgetVersion và budgetApprovalId. Đường chat thật, trước reserve, đọc snapshot Durable State và yêu cầu approval khớp chính xác dailyCapUsd, monthlyCapUsd, budgetVersion và budgetApprovalId đang hiệu lực; biến môi trường ngân sách không còn là nguồn quyết định cuối.
4. STOP ưu tiên, RESUME fail closed: operator đã xác thực có thể STOP ngay khi durable authority ghi được trạng thái dừng, kể cả checkpoint binding, secret, audit append hoặc checkpoint write lỗi; kết quả ghi auditCheckpoint pending-recovery và không mở lại. RESUME cần xác nhận riêng, checkpoint recovery thành công trước khi tiêu thụ approval một lần, audit append và checkpoint write thành công; lỗi sau khi trạng thái đã mở sẽ tự STOP lại.

Kiểm thử bổ sung trong brain-integration.mts và brain-private-preview.mts: config khác bị approval cũ từ chối, rollback approval gắn checksum đích, checkpoint regression/conflict/idempotent/concurrent, lagging prefix recovery, missing checkpoint fail closed, transient checkpoint put recovery, Durable budget mismatch, STOP khi không checkpoint, RESUME không tiêu thụ approval khi recovery lỗi, RESUME ghi checkpoint lỗi thì re-stop.

Giới hạn còn lại không đổi: Cloudflare Access riêng TRI, audience, AI Gateway riêng TRI, Billing Read và Simulation Provider acceptance sau đăng nhập thật vẫn chờ Tri cấp quyền tối thiểu qua trang bảo mật hoặc cấu hình dashboard. Không tái sử dụng Access application Angel AI Control Center Preview, AI Gateway angel-ai, secret hay ngân sách Angel AI cho TRI.

## Cập nhật Private Preview Infrastructure PASS và điều kiện trước Layer 2B

Sau kiểm toán SHA 0707a1a, Angel GPT xác nhận Private Preview Infrastructure PASS trong phạm vi cấu hình đã kiểm tra: Access TRI Brain Private Preview Owner Only, audience khớp Pages Preview, Durable State và Checkpoint riêng, AI Gateway tri-brain-private-preview authentication ON, BYOK Only ON, cache TTL 0, collect logs OFF, multiprovider OFF, retry tối đa 1, rate limit 1 request mỗi 60 giây, Simulation Provider, ngân sách ngày và tháng 0 USD, production không env hoặc binding bộ não. Phần điểm chặn token ở trên là lịch sử trước khi Tri kết nối trực tiếp Cloudflare qua đăng nhập, không còn là trạng thái hiện hành. Billing Read vẫn chưa xác minh hóa đơn trực tiếp; không nâng gói, mua credit hoặc bật Unified Billing.

Điều kiện RESUMING đã hoàn thiện trong mã và kiểm thử: trạng thái Emergency bền vững gồm RUNNING, STOPPED và RESUMING. RESUME tiêu thụ approval một lần và chuyển STOPPED sang RESUMING trong cùng mutation Durable; stopped vẫn true suốt RESUMING nên reserve, execution claim và mọi provider recheck đều bị khóa trong lúc audit append và checkpoint write. Chỉ sau audit và checkpoint thành công mới chuyển RESUMING sang RUNNING. Lỗi audit hoặc checkpoint chuyển RESUMING về STOPPED. Lệnh trực tiếp setEmergencyStop(false) không thể mở STOPPED hoặc RESUMING. Kiểm thử quan sát ngay trong checkpoint put: state RESUMING, stopped true, claimExecution false, reserve null.

Cách ly URL deployment cố định đã kiểm tra và khắc phục ngày 28/12/2026: trước cập nhật, branch Preview trả 302 Cloudflare Access nhưng các deployment cố định 8a96450c, d71381a9 và f8995868 trả giao diện 200, chat bị chặn 503 fail closed. Access application TRI đã bổ sung self-hosted domain *.tri-fun-rich.pages.dev bên cạnh hostname branch, giữ nguyên policy chỉ email Tri và audience. Sau cập nhật, branch và cả ba deployment cố định đều GET 302 và POST /api/chat 302 sang Cloudflare Access. Apex tri-fun-rich.pages.dev và production tri.fun.rich vẫn GET 200, POST /api/chat 405 UI ONLY. Tài nguyên Angel AI không sửa hoặc tái sử dụng.

Giới hạn còn lại: Tri đăng nhập One-time PIN và nghiệm thu Simulation Provider, Admin Control, Emergency Stop, audit, checkpoint, settlement trên Private Preview; Billing Read để xác minh hóa đơn; Layer 2B vẫn cần phê duyệt riêng System Instructions, nhà cung cấp, model ID, khóa qua trang bảo mật, ngân sách và phạm vi. Không khóa mô hình, chi AI, dữ liệu thật, merge production, Agent Run, MCP, Connector, gửi tin, quà hay tài chính.


Cập nhật thuật ngữ 11:53 ngày 28/12/2026 theo chỉ đạo Tri: provider và model kiểm thử hiển thị Simulation - Mô phỏng, trạng thái kiểm thử hiển thị Test - Kiểm thử. Định danh kỹ thuật chính là simulation; định danh cũ chỉ còn là alias tương thích ở tầng cấu hình lưu trữ, biến môi trường, audit và import, được chuẩn hóa thành simulation và không hiển thị trên UI, chat response hay hồ sơ hiện hành.

## Cập nhật điều kiện Angel GPT sau SHA 17a9f2f - 28/12/2026

- Emergency RESUME dùng resumeGeneration và resumeTransactionId bền vững trong Durable State.
- STOP chen vào RESUMING tăng generation, xóa transaction hiện hành; complete hoặc abort của transaction cũ bị từ chối và không thể hoàn tất RESUME mới.
- Chỉ transaction và generation khớp chính xác mới chuyển RESUMING sang RUNNING; abort khớp mới chuyển về STOPPED và tăng generation.
- Regression test bao phủ STOP chen RESUME, stale complete, stale abort và complete transaction mới.
- Simulation - Mô phỏng, Test - Kiểm thử, ngân sách mô hình 0 USD, production UI ONLY.

## Sự cố cổng tích hợp sau đồng bộ env Simulation - 28/12/2026

Tri báo lúc 13:46 ngày 28/12/2026 chat Private Preview trả trạng thái cổng tích hợp chưa cấu hình sau SHA e8d66d3 và đồng bộ `TRI_BRAIN_PROVIDER=simulation`. Kiểm tra Cloudflare cho thấy Preview vẫn đủ env Access, audience khớp Access application TRI, provider Simulation, ngân sách 0 USD và hai Durable Object bindings State/Checkpoint; production không env hoặc binding bộ não. Hai secret Pages chỉ hiển thị dạng `secret_text` với giá trị rỗng qua API đọc, nên không thể phân biệt secret còn nguyên với secret đã bị ghi rỗng trong lần PATCH đồng bộ env. Đường mã trả `integrated-gateway-not-configured` khi thiếu một trong hai secret hoặc binding.

Khắc phục an toàn: xoay cả internal token và checkpoint secret phía máy chủ, đồng bộ internal token giữa Worker `tri-brain-state-preview` và Pages Preview, bật cờ một lần `TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED=true` chỉ ở Preview để ký lại checkpoint khi seq, lastHash và instructionsVersion khớp chuỗi hash audit đã xác minh. Không có cờ, hoặc hash không khớp, recovery vẫn fail closed. Sau khi Tri nghiệm thu Simulation thành công, tắt cờ xoay secret và redeploy Preview. Không sửa tài nguyên Angel AI, không khóa mô hình, không chi AI, production UI ONLY.

## Final Owner Test Emergency Stop - 28/12/2026

Tri nghiệm thu trên Private Preview lúc 14:12 đến 14:14 ngày 28/12/2026: Simulation chat hoàn thành SETTLED; bật Emergency Stop và giao diện báo đã cập nhật; chat khi STOP bị chặn nhưng thông điệp hiển thị sai là cổng tích hợp chưa cấu hình; RESUME tắt Emergency Stop và báo đã cập nhật; chat Simulation sau RESUME hoàn thành SETTLED.

Nguyên nhân thông điệp sai nằm ở frontend: `tri-chat.js` bỏ qua `reason` JSON từ máy chủ và ánh xạ mọi lỗi không phải 401 thành cổng tích hợp chưa cấu hình. Máy chủ đã trả 503 `emergency-stop` trước reserve và provider. Frontend đã sửa để đọc reason: `emergency-stop` hiển thị Emergency Stop đang bật và chưa gọi nhà cung cấp; chỉ `integrated-gateway-not-configured` mới hiển thị thiếu cấu hình; lỗi khác hiển thị mã chặn an toàn. Regression test khóa reason máy chủ và ánh xạ frontend.

Sau các lượt SETTLED và audit Emergency Stop/RESUME thành công, checkpoint đã ký lại bằng secret mới trong điều kiện hash prefix khớp. Cờ một lần `TRI_AUDIT_CHECKPOINT_ROTATION_APPROVED` được gỡ khỏi Pages Preview và redeploy; secret, hai Durable bindings, Simulation và ngân sách 0 USD giữ nguyên. Production tri.fun.rich giữ UI ONLY, không env hoặc binding bộ não.
