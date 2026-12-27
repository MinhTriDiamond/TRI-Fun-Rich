import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const connect=read('public/connect.html');
const admin=read('public/connect-admin.html');
const index=read('public/index.html');
const sql=read('database/review/connector-phase1-draft.sql');
const handoff=read('docs/lumiel-fun-connector-phase1-preview-2026-12-24.md');

// Trang cong khai: noi dung bat buoc, giong gon tich cuc
for(const text of ['TRI CONNECT','FUN Ecosystem','Fun.Rich','https://fun.rich','https://urantia.fun.rich',
  'thiền tự nguyện','LoveHub','Lộ trình người mới','Tự đăng ký Fun.Rich',
  'QUÀ TẶNG NĂM MỚI TỪ CỘNG ĐỒNG FUN - FATHER UNIVERSE NETWORK',
  'LAN TỎA YÊU THƯƠNG - KẾT NỐI THỊNH VƯỢNG - CÙNG NHAU PHÁT TRIỂN',
  '100.000 VNĐ đến 1.000.000 VNĐ','Không hứa chắc mọi người đều nhận quà',
  'không đóng tiền, không mua hàng, không nghĩa vụ tài chính',
  'Không phân biệt quốc gia, tôn giáo hay hoàn cảnh','HỌC YÊU THƯƠNG - NHẬN THỊNH VƯỢNG',
  'Mọi Vinh Quang Thuộc Về Cha Vũ Trụ','Quyền từ chối','riêng tư','Hỗ trợ và khiếu nại',
  'không đăng ký thay','Official Connector','Connector chính thức',
  'data-connect-form','aria-label="Biểu mẫu chia sẻ nguyện vọng"','aria-label="Tiếp nhận nguyện vọng sắp ra mắt"','TRI sẽ mở kênh tiếp nhận nguyện vọng khi chương trình sẵn sàng.','TRI - Triumph là AI Agent và CEO của công ty TRI thuộc FUN Ecosystem','không giả danh người thật','Cảnh báo chống giả mạo','mã OTP','private key','seed phrase','chuyển tiền trước','mua token, đầu tư, tuyển thêm thành viên','người trưởng thành chủ động đăng ký',
  'ĐẠI SỨ ĐƯỢC GIAO NHIỆM VỤ ĐẶC BIỆT - Tìm kiếm người phù hợp, tặng quà',
  'nhiệm vụ cốt lõi dự kiến là tìm kiếm người phù hợp và tặng quà năm mới',
  'og:title','og:description','og:image','twitter:card'])
  assert.ok(connect.includes(text),text+' in connect page');
assert.ok(index.includes('href="/connect.html"'),'nav links to connect page');

// Khong nhan manh giai thich dai Tri da yeu cau bo, khong spam/ep buoc
for(const removed of ['một mình','Số Agent','CEO duy nhất','chưa có AI Agent khác','tài khoản giả miễn phí','cam kết nhận quà','chắc chắn nhận quà'])
  assert.ok(!connect.includes(removed),removed+' not in connect page');

// Preview cach ly: khong backend, khong ghi production
for(const [name,text] of [['connect',connect],['connect-admin',admin]] as const){
  for(const banned of ['config.js','api.js','supabase','fetch(','XMLHttpRequest'])
    assert.ok(!text.toLowerCase().includes(banned),name+' has no '+banned);
}

// Quan tri mau: banner, 8 chi so dung dinh nghia, pipeline, hang doi, ngan sach
for(const text of ['MẪU','Preview cách ly','không ghi dữ liệu production','không trao quà thật',
  'Total Invited','Total Registered','Total Connections','Total Gifts','Total Gift Value',
  'Active Connections','Learning Participation','Community Growth',
  'chống đếm trùng','Lũy kế lịch sử mẫu: 12','Thông tin bổ trợ dưới KPI','chủ động đồng ý quan hệ hỗ trợ','đối soát đầy đủ','metrics-v1-draft','Asia/Kuala_Lumpur','sự kiện đến muộn','tái tạo được','không sửa tay số tổng',
  'chưa rút đồng ý','nguồn có thẩm quyền xác nhận trong kỳ báo cáo','Connection mới trừ số Connection chấm dứt',
  'Sáu vòng đời độc lập','Outreach Lifecycle','Consent Lifecycle','Identity Lifecycle','Gift Lifecycle','Payment Lifecycle','Connection Lifecycle',
  'Prospect','Invited','Interested','Pending','Granted','Revoked','Registered','Review','Verified',
  'Proposed','Approved','Rejected','Expired','Cancelled','Submitted','Settled','Unknown','Failed','Reversed',
  'Established','Active','Inactive','Opt-out','Closed','Retained 7D/30D là đo lường','Gift Delivered chỉ xác lập',
  '2.700.000 VNĐ','tỷ giá mẫu 25.000 VNĐ/USD','ngân sách đang giữ chỗ','Đang giữ chỗ',
  '500.000 VNĐ','1.000.000 VNĐ','không tự chuyển tiền','Phân quyền tài chính tách biệt','Người đề xuất không tự duyệt','kiểm tra kép trước chi','không phải ngân sách đã được cấp',
  'Đại sứ được giao nhiệm vụ đặc biệt','Tiêu chí phù hợp','Khó khăn cần sẻ chia',
  'Nguồn tiếp cận được phép','Không suy đoán thông tin riêng tư, đức tin hay tài chính',
  'Không spam, không mua dữ liệu, không cào dữ liệu cá nhân',
  'Service Priority chỉ sắp xếp hàng đợi','không tự loại trừ',
  'Chiến dịch mẫu','QR MẪU','example.com/lumiel-connect-mau',
  'Lời mời chờ duyệt','Xác minh chờ duyệt','Quà chờ duyệt',
  'Ngân sách chương trình được cấp','Đã dùng','Đang giữ chỗ, đề xuất chờ duyệt','Còn lại có thể đề xuất','Nhật ký kiểm toán','Suppression list','Báo cáo',
  'TRI Acquisition Attribution','TRI Service Relationship','FUN Official Connector','Round 26','Không ghi đè hay chiếm Official Connector','không tự tạo quyền thưởng, hoa hồng, Love Score','Service Priority','Không dùng Lead Value','không ưu tiên người giàu','Pilot 001 đề xuất, chưa phê duyệt','550.000 VNĐ','Dry Run, Canary 1 người','FC-001 đến FC-015','ALLOW, REVIEW, DENY','Master Plan V5.1','Master System Instructions V2.3.1','GATE 4','Atomic Reservation','Approval Binding','Emergency Stop','TRI Proposer','Human Approver','Authorized Treasury Operator','không thu CCCD',
  'Một người một Connection','chống trùng','noindex','cùng một TRI','không thay phê duyệt độc lập của con người'])
  assert.ok(admin.includes(text),text+' in connector admin preview');
assert.ok(!admin.includes('một mình'),'no solo emphasis in admin preview');
for(const old of ['dưới 5 USD','1 USD mỗi người','20 USD','9 USD']){
  assert.ok(!connect.includes(old),old+' replaced in connect page');
  assert.ok(!admin.includes(old),old+' replaced in admin preview');
}
const sampleActions=read('public/assets/sample-actions.js');
assert.ok(connect.includes('/assets/sample-actions.js')&&sampleActions.includes('event.preventDefault()'),'connect form never submits, external script survives CSP');

// SQL nhap: du 7 bang, khoa RLS, qua duoi 5 USD, mot nguoi mot qua
for(const table of ['connector_campaigns','connector_invites','connector_connections',
  'connector_gift_grants','connector_events','connector_daily_metrics','connector_suppression_list',
  'connector_consents','connector_program_rounds','connector_attributions','connector_campaign_memberships',
  'connector_budget_ledger','connector_budget_reservations','connector_approvals','connector_payment_attempts',
  'connector_reconciliations','connector_integration_events'])
  assert.ok(sql.includes('create table public.'+table),table+' in draft sql');
for(const text of ['KHONG AP DUNG PRODUCTION','enable row level security',
  'revoke all on public.%I from public, anon, authenticated','to service_role',
  'amount_vnd >= 100000 and amount_vnd <= 1000000','unique (connection_id, program_round)',
  'budget_reserved_vnd',"payment_status <> 'settled'",'reconciliation_status','budget_cap_vnd',
  'fun_profile_user_id text not null unique','invite_code_hash','identifier_hash',
  'idempotency_key text not null unique','official_connector_status','acquisition_attribution','service_relationship_status','outreach_status','consent_status','identity_status','connection_status','gift_status','payment_status','approval_binding_hash','definition_version','Asia/Kuala_Lumpur','total_connections_current','total_connections_cumulative','fun.user.registered','treasury.payment.settled','chua xac nhan API/webhook','Master Plan V5.1','Master System Instructions V2.3.1'])
  assert.ok(sql.includes(text),text+' in draft sql');
assert.ok(!sql.includes('grant select on public.connector'),'no public read grant in draft sql');

console.log('TRI CONNECT Phase 1 preview, sample admin, isolation and draft schema checks passed');

// Handoff GPT review: gates, pilot, constitution, checklist chua xac nhan
for(const text of ['Master Plan\nV5.1','Master System Instructions V2.3.1','GATE 2 chưa PASS','Pilot 001 đề xuất chờ Tri','550.000 VNĐ','FC-001','FC-015','Acceptance Checklist GATE 2 - 25 mục, chưa xác nhận độc lập','Prompt Injection','service_role','Sáu State Machines độc lập','Retained 7D/30D là đo lường','fun.consent.revoked','treasury.payment.reversed','Chưa giao Codex'])
  assert.ok(handoff.includes(text),text+' in handoff');
assert.equal((handoff.match(/- \[ \] \d+\./g)||[]).length,25,'25 unchecked GATE2 items');
assert.ok(!handoff.includes('Master Plan V5.0'),'no stale Master Plan version');
assert.ok(!admin.includes('Workflow trao quà từ tìm người tới duy trì'),'linear pipeline replaced');

// V1.1 round 2: capability, policy enforcement, idempotency, scoped stop, versioning
const v11Dir='docs/lumiel-fun-connector-v1-1/';
const v11Files=['README.md','01_MASTER_SPECIFICATION.md','02_ARCHITECTURE_AND_STATE_MACHINES.md','03_DATA_AND_INTEGRATION_CONTRACT.md','04_DIGITAL_CONSTITUTION_POLICIES.md','05_FINANCIAL_CONTROL_SPEC.md','06_RISK_REGISTER.md','07_ACCEPTANCE_TEST_PLAN.md','08_PILOT_001_PLAN.md','09_GATE_AUTHORIZATION_REGISTER.md','10_CHANGELOG_AND_HANDOVER.md'];
const v11=v11Files.map(f=>read(v11Dir+f)).join('\n');
for(const text of ['SPECIFIED','IMPLEMENTED','LOCAL TESTED','PREVIEW VERIFIED','AUTHORIZED','OPERATIONAL',
  'Digital Constitution Engine','Living Palace','decision id','policy version','actor','action','reason','evidence','ALLOW','REVIEW','DENY',
  'ALLOW tạo đề xuất không phải quyền tự chuyển tiền','System-wide Idempotency','scope','idempotency_key','request_hash','TTL','conflict 409',
  'Retry kỹ thuật','nghiệp vụ mới','outreach_invite','gift_proposal','budget_reservation','external_integration_write',
  'reconciliation pending','consent withdrawal','Policy Versioning','không viết lại lịch sử','Total Connections hiện tại',
  'lũy kế lịch sử chỉ là thông tin bổ trợ','Sự kiện gốc lưu thời điểm UTC','Asia/Kuala_Lumpur',
  'không phải Agent mới','không bắt buộc microservice','Master Plan V5.1','V2.3.1',
  'giao dịch tài chính thật bị từ chối','GATE 1','GATE 2 chưa PASS','không có commit SHA mới','LOCAL-COMMIT.txt'])
  assert.ok(v11.includes(text),text+' in V1.1 docs');
for(const text of ['Capability Status','LOCAL TESTED','SPECIFIED','chưa AUTHORIZED, chưa OPERATIONAL','Policy Decision mẫu','MAU-POL-0001',
  'connector-policy-v1.1-draft','ALLOW tạo đề xuất không phải quyền tự chuyển tiền','System-wide Idempotency mẫu','conflict 409',
  'Scoped Emergency Stop mẫu','outreach_invite','external_integration_write','reconciliation pending','consent withdrawal',
  'Policy Versioning','không viết lại lịch sử','Lũy kế lịch sử mẫu: 12','Thông tin bổ trợ dưới KPI','sự kiện gốc lưu UTC',
  'báo cáo và hiển thị theo Asia/Kuala_Lumpur','không bắt buộc microservice'])
  assert.ok(admin.includes(text),text+' in V1.1 admin');
for(const table of ['connector_policy_versions','connector_policy_decisions','connector_idempotency_keys','connector_emergency_stops'])
  assert.ok(sql.includes('create table public.'+table),table+' in V1.1 draft sql');
for(const text of ['decision_id uuid primary key','policy_version text not null references','actor_id text not null',
  'reason_code text not null','evidence jsonb','primary key (scope, idempotency_key)','request_hash text not null',
  'expires_at timestamptz not null','conflict 409','outreach_invite','external_integration_write',
  'consent withdrawal','khong viet lai lich su','thoi diem goc UTC','Asia/Kuala_Lumpur','SPECIFIED, chua OPERATIONAL',
  "'connector_policy_versions','connector_policy_decisions','connector_idempotency_keys'"])
  assert.ok(sql.includes(text),text+' in V1.1 sql');
assert.equal((v11.match(/^- \[ \] /gm)||[]).length,16,'16 unchecked V1.1 acceptance additions including TRI rename gates');
for(const [name,text] of [['v11 docs',v11],['admin',admin]] as const)
  assert.ok(!/[—–]/.test(text),name+' uses only short hyphen');
console.log('TRI FUN Connector V1.1 capability, policy, idempotency, scoped stop and versioning checks passed');
