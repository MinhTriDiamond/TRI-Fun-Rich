-- LUMIEL FUN Connector Phase 1 - MIGRATION NHAP, CHI DE REVIEW.
-- KHONG AP DUNG PRODUCTION. GATE 1 cho Tri phe duyet Preview, GATE 2 chua PASS,
-- GATE 3 pilot chua phe duyet, GATE 4 production/expansion rieng.
-- Nen dinh huong: Master Plan V5.1 va Master System Instructions V2.3.1.
-- Ba ghi nhan tach rieng: LUMIEL Acquisition Attribution,
-- LUMIEL Service Relationship, FUN Official Connector. Khong ghi de/chiem/
-- tu tao Official Connector, khong thuong/hoa hong/Love Score tu attribution.
-- Integration events chi la de xuat, chua xac nhan API/webhook Fun.Rich ton tai.
-- Nguyen tac: RLS bat, khong cap quyen anon/authenticated, chi service_role
-- phia may chu; ma moi va dinh danh suppression luu dang bam; khong luu mat
-- khau, ma xac thuc, khoa rieng hay cum tu khoi phuc.

create table public.connector_campaigns (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  channel text not null,
  status text not null default 'draft'
    check (status in ('draft','pending_approval','active','paused','closed')),
  -- Chuong trinh Qua tang Nam Moi: ngan sach duoc cap bang VND, Tri chot truoc pilot.
  budget_cap_vnd bigint not null check (budget_cap_vnd >= 0),
  gift_min_vnd bigint not null default 100000 check (gift_min_vnd >= 100000),
  gift_max_vnd bigint not null default 1000000 check (gift_max_vnd <= 1000000 and gift_max_vnd >= gift_min_vnd),
  funding_source text,
  fee_reserve_vnd bigint not null default 0 check (fee_reserve_vnd >= 0),
  emergency_stop boolean not null default false,
  approved_by text,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.connector_invites (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.connector_campaigns(id),
  invite_code_hash text not null unique,
  channel text not null,
  consent_basis text not null
    check (consent_basis in ('subscribed','asked','referred_with_consent','community_permitted')),
  status text not null default 'pending_approval'
    check (status in ('pending_approval','approved','sent','clicked','expired','opted_out','rejected')),
  approved_by text,
  sent_at timestamptz,
  expires_at timestamptz,
  click_count integer not null default 0 check (click_count >= 0),
  created_at timestamptz not null default now()
);

create table public.connector_connections (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.connector_campaigns(id),
  invite_id uuid references public.connector_invites(id),
  fun_profile_user_id text not null unique,
  acquisition_attribution text not null default 'lumiel'
    check (acquisition_attribution in ('lumiel','none','other_approved')),
  service_relationship_status text not null default 'pending'
    check (service_relationship_status in ('pending','granted','revoked','expired','withdrawn')),
  -- FUN Official Connector tach rieng, chi ghi khi quy tac chinh thuc Round 26
  -- xac lap. Qua/moi khong tu tao, khong ghi de Official Connector hien co.
  official_connector_status text not null default 'not_established'
    check (official_connector_status in ('not_established','established_by_official_rule')),
  official_connector_effective_at timestamptz,
  -- Sau state machines doc lap. Retained 7D/30D la measurement, khong phai status.
  outreach_status text not null default 'prospect'
    check (outreach_status in ('prospect','invited','interested','declined','suppressed')),
  consent_status text not null default 'pending'
    check (consent_status in ('pending','granted','revoked','expired','withdrawn')),
  identity_status text not null default 'registered'
    check (identity_status in ('registered','review','verified','ineligible','duplicate_review')),
  connection_status text not null default 'established'
    check (connection_status in ('established','active','inactive','opt_out','closed')),
  is_adult_confirmed boolean not null default false,
  service_priority_note text,
  consent_recorded_at timestamptz,
  registered_at timestamptz,
  verified_at timestamptz,
  last_activity_at timestamptz,
  last_learning_at timestamptz,
  opted_out_at timestamptz,
  created_at timestamptz not null default now(),
  check (official_connector_status = 'not_established'
    or official_connector_effective_at is not null)
);

create table public.connector_gift_grants (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connector_connections(id),
  -- Mot nguoi nhan nhieu lan chi theo chuong trinh/dot khac duoc duyet.
  program_round text not null,
  campaign_id uuid not null references public.connector_campaigns(id),
  amount_vnd bigint not null check (amount_vnd >= 100000 and amount_vnd <= 1000000),
  need_summary text,
  eligibility_note text,
  -- De xuat khoa giu ngan sach khi cho duyet de khong vuot tran chuong trinh.
  budget_reserved_vnd bigint not null check (budget_reserved_vnd = amount_vnd),
  transfer_method text,
  recipient_masked text,
  eligibility_checks jsonb not null default '{}'::jsonb,
  gift_status text not null default 'proposed'
    check (gift_status in ('proposed','pending','approved','rejected','expired','cancelled')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending','submitted','settled','unknown','failed','reversed')),
  reconciliation_status text not null default 'pending'
    check (reconciliation_status in ('pending','matched','mismatch','reversed')),
  proposed_by text not null,
  approved_by text,
  treasury_operator text,
  approval_binding_hash text,
  proposal_expires_at timestamptz,
  tx_reference text,
  evidence_reference text,
  rejection_reason text,
  -- Tai san so neu dung: ghi asset/network/amount/rate/source/fee/lock time.
  asset_code text,
  asset_network text,
  asset_amount_numeric numeric,
  fx_rate_vnd numeric,
  fx_rate_source text,
  fee_vnd bigint not null default 0 check (fee_vnd >= 0),
  fx_locked_at timestamptz,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  delivered_at timestamptz,
  unique (connection_id, program_round),
  check (gift_status <> 'approved' or (approved_by is not null and approved_at is not null
    and approval_binding_hash is not null)),
  check (payment_status <> 'settled' or (tx_reference is not null and delivered_at is not null
    and transfer_method is not null and reconciliation_status = 'matched'))
);

create table public.connector_events (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.connector_campaigns(id),
  invite_id uuid references public.connector_invites(id),
  connection_id uuid references public.connector_connections(id),
  event_type text not null
    check (event_type in ('outreach.prospect','outreach.invited','outreach.interested',
      'outreach.declined','outreach.suppressed','consent.pending','consent.granted',
      'consent.revoked','consent.expired','consent.withdrawn','identity.registered',
      'identity.review','identity.verified','identity.ineligible','identity.duplicate_review',
      'gift.proposed','gift.pending','gift.approved','gift.rejected','gift.expired',
      'gift.cancelled','payment.pending','payment.submitted','payment.settled',
      'payment.unknown','payment.failed','payment.reversed','connection.established',
      'connection.active','connection.inactive','connection.opt_out','connection.closed',
      'learning.participated','complaint','emergency_stop','policy.allow','policy.review','policy.deny')),
  schema_version text not null default 'connector-event-v1-draft',
  actor_role text check (actor_role in ('public_visitor','lumiel_agent','reviewer','approver','treasury_operator','auditor','system')),
  source text not null,
  idempotency_key text not null unique,
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create table public.connector_daily_metrics (
  day date not null,
  definition_version text not null default 'metrics-v1-draft',
  timezone text not null default 'Asia/Kuala_Lumpur' check (timezone = 'Asia/Kuala_Lumpur'),
  period_start timestamptz not null,
  period_end timestamptz not null,
  source_event_watermark timestamptz,
  rebuilt_at timestamptz,
  campaign_id uuid references public.connector_campaigns(id),
  channel text not null default 'all',
  total_invited integer not null default 0 check (total_invited >= 0),
  total_registered integer not null default 0 check (total_registered >= 0),
  total_connections_current integer not null default 0 check (total_connections_current >= 0),
  total_connections_cumulative integer not null default 0 check (total_connections_cumulative >= 0),
  total_gifts integer not null default 0 check (total_gifts >= 0),
  -- Chi tinh qua payment settled da doi soat, khong tinh de xuat chua duyet/chua chuyen.
  total_gift_value_vnd bigint not null default 0 check (total_gift_value_vnd >= 0),
  budget_cap_vnd bigint not null default 0 check (budget_cap_vnd >= 0),
  budget_reserved_vnd bigint not null default 0 check (budget_reserved_vnd >= 0),
  active_connections integer not null default 0 check (active_connections >= 0),
  learning_participation integer not null default 0 check (learning_participation >= 0),
  community_growth integer not null default 0,
  opt_outs integer not null default 0 check (opt_outs >= 0),
  complaints integer not null default 0 check (complaints >= 0),
  primary key (day, definition_version, campaign_id, channel),
  check (period_end > period_start)
);

create table public.connector_suppression_list (
  id uuid primary key default gen_random_uuid(),
  identifier_hash text not null unique,
  reason text not null check (reason in ('opted_out','complaint','duplicate','fraud_review')),
  campaign_id uuid references public.connector_campaigns(id),
  created_at timestamptz not null default now()
);

-- Thuc the bo sung de xuat truoc pilot that. Van la nhap review, chua ap production.
-- Neu schema thuc te da dap ung rang buoc tuong duong thi khong tao trung.
create table public.connector_program_rounds (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.connector_campaigns(id),
  code text not null,
  status text not null default 'draft' check (status in ('draft','approved','active','paused','closed')),
  max_recipients integer check (max_recipients is null or max_recipients >= 0),
  gift_amount_vnd bigint check (gift_amount_vnd is null or (gift_amount_vnd >= 100000 and gift_amount_vnd <= 1000000)),
  budget_cap_vnd bigint not null check (budget_cap_vnd >= 0),
  fee_reserve_vnd bigint not null default 0 check (fee_reserve_vnd >= 0),
  one_gift_per_person boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  approved_by text,
  unique (campaign_id, code)
);

create table public.connector_consents (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connector_connections(id),
  consent_type text not null check (consent_type in ('outreach','service_relationship','gift_review','public_story')),
  status text not null check (status in ('pending','granted','revoked','expired','withdrawn')),
  evidence_reference text,
  granted_at timestamptz,
  revoked_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.connector_attributions (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connector_connections(id),
  attribution_type text not null check (attribution_type in ('lumiel_acquisition','lumiel_service_relationship','fun_official_connector')),
  source text not null,
  evidence_reference text,
  effective_at timestamptz not null default now(),
  superseded_at timestamptz,
  unique (connection_id, attribution_type, effective_at)
);

create table public.connector_campaign_memberships (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.connector_campaigns(id),
  program_round_id uuid references public.connector_program_rounds(id),
  connection_id uuid not null references public.connector_connections(id),
  eligibility_status text not null default 'review' check (eligibility_status in ('review','eligible','ineligible','duplicate_review')),
  recipient_verification_status text not null default 'pending' check (recipient_verification_status in ('pending','verified','review','rejected')),
  recipient_fingerprint_hash text,
  created_at timestamptz not null default now(),
  unique (campaign_id, connection_id)
);

create table public.connector_budget_ledger (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.connector_campaigns(id),
  program_round_id uuid references public.connector_program_rounds(id),
  entry_type text not null check (entry_type in ('funded','reserved','released','spent','fee_reserved','fee_spent','reversed','adjustment')),
  amount_vnd bigint not null,
  gift_grant_id uuid references public.connector_gift_grants(id),
  idempotency_key text not null unique,
  actor_role text not null check (actor_role in ('lumiel_agent','reviewer','approver','treasury_operator','auditor','system')),
  created_at timestamptz not null default now()
);

create table public.connector_budget_reservations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.connector_campaigns(id),
  program_round_id uuid references public.connector_program_rounds(id),
  gift_grant_id uuid not null unique references public.connector_gift_grants(id),
  amount_vnd bigint not null check (amount_vnd > 0),
  fee_reserve_vnd bigint not null default 0 check (fee_reserve_vnd >= 0),
  status text not null default 'reserved' check (status in ('reserved','released','spent','expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  released_at timestamptz
);
-- Atomic reservation va tran ngan sach phai enforce trong transaction/function
-- backend khi thiet ke that; bang nhap nay chua tu no bao dam chong race condition.

create table public.connector_approvals (
  id uuid primary key default gen_random_uuid(),
  gift_grant_id uuid not null references public.connector_gift_grants(id),
  decision text not null check (decision in ('approved','rejected','expired','cancelled')),
  approver_id text not null,
  binding_hash text not null,
  amount_vnd bigint not null check (amount_vnd >= 100000 and amount_vnd <= 1000000),
  recipient_fingerprint_hash text not null,
  transfer_method text not null,
  decided_at timestamptz not null default now(),
  expires_at timestamptz
);

create table public.connector_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  gift_grant_id uuid not null references public.connector_gift_grants(id),
  approval_id uuid not null references public.connector_approvals(id),
  idempotency_key text not null unique,
  status text not null default 'pending' check (status in ('pending','submitted','settled','unknown','failed','reversed')),
  treasury_operator text not null,
  tx_reference text unique,
  submitted_at timestamptz,
  settled_at timestamptz,
  failure_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.connector_reconciliations (
  id uuid primary key default gen_random_uuid(),
  payment_attempt_id uuid not null references public.connector_payment_attempts(id),
  status text not null check (status in ('pending','matched','mismatch','reversed')),
  settled_amount_vnd bigint check (settled_amount_vnd is null or settled_amount_vnd >= 0),
  fee_vnd bigint not null default 0 check (fee_vnd >= 0),
  evidence_reference text,
  reconciled_by text,
  reconciled_at timestamptz,
  unique (payment_attempt_id, status, reconciled_at)
);

create table public.connector_integration_events (
  id uuid primary key default gen_random_uuid(),
  external_event_id text not null unique,
  event_type text not null check (event_type in ('fun.user.registered','fun.user.verified','fun.consent.granted','fun.consent.revoked','fun.learning.completed','fun.activity.qualified','treasury.payment.settled','treasury.payment.reversed')),
  source text not null,
  schema_version text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  signature_verified boolean not null default false,
  replay_nonce_hash text,
  processing_status text not null default 'pending' check (processing_status in ('pending','processed','duplicate','rejected','late_reprocessed')),
  payload jsonb not null default '{}'::jsonb
);
-- Cac event tren chi la Integration Contract de xuat, chua xac nhan ton tai.
-- Backend phai xac thuc nguon/chu ky, chong replay, xu ly trung/sai thu tu/den muon.
-- Vai tro nghiep vu public_visitor, lumiel_agent, reviewer, approver,
-- treasury_operator, auditor phai enforce o backend. service_role khong vao
-- frontend, prompt hay Preview. Audit can co che chong sua/xoa trai phep rieng.

-- V1.1: policy versioning, policy decisions, system-wide idempotency,
-- scoped emergency stop. Tat ca SPECIFIED, chua backend enforcement that.
create table public.connector_policy_versions (
  policy_version text primary key,
  status text not null check (status in ('draft','approved','active','superseded')),
  effective_from timestamptz,
  effective_to timestamptz,
  source_reference text not null,
  checksum text,
  approved_by text,
  changelog text,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_from is null or effective_to > effective_from)
);

create table public.connector_policy_decisions (
  decision_id uuid primary key default gen_random_uuid(),
  policy_version text not null references public.connector_policy_versions(policy_version),
  actor_id text not null,
  actor_role text not null check (actor_role in ('public_visitor','lumiel_agent','reviewer','approver','treasury_operator','auditor','system')),
  action text not null,
  resource_type text not null,
  resource_id text,
  decision text not null check (decision in ('allow','review','deny')),
  reason_code text not null,
  request_hash text not null,
  evidence_reference text,
  evidence jsonb not null default '{}'::jsonb,
  idempotency_key text not null unique,
  audit_previous_hash text,
  audit_hash text,
  occurred_at timestamptz not null default now()
);
-- ALLOW chi dung scope, vi du tao gift proposal; khong phai quyen tu chuyen tien.
-- Decision/approval luu policy version hieu luc, khong viet lai lich su.

create table public.connector_idempotency_keys (
  scope text not null,
  idempotency_key text not null,
  request_hash text not null,
  actor_id text not null,
  resource_type text,
  resource_id text,
  status text not null default 'processing' check (status in ('processing','completed','failed')),
  response_reference text,
  response_status integer,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (scope, idempotency_key)
);
-- Retry cung scope/key/request_hash nhan ket qua cu. Cung key khac hash: conflict 409.
-- Het TTL khong xoa khoa duy nhat nghiep vu nhu FUN User ID/event/payment logical id.

create table public.connector_emergency_stops (
  scope text primary key check (scope in ('outreach_invite','gift_proposal','budget_reservation','payment','external_integration_write')),
  active boolean not null default false,
  reason text,
  activated_by text,
  activated_at timestamptz,
  released_by text,
  released_at timestamptz,
  evidence_reference text,
  check ((active and activated_by is not null and activated_at is not null) or not active)
);
-- Stop chan hanh dong moi theo scope; audit, reconciliation pending,
-- consent withdrawal, suppression, khieu nai va data protection van duy tri.

alter table public.connector_approvals
  add column policy_version text references public.connector_policy_versions(policy_version),
  add column policy_decision_id uuid references public.connector_policy_decisions(decision_id);
alter table public.connector_events
  add column policy_version text references public.connector_policy_versions(policy_version),
  add column policy_decision_id uuid references public.connector_policy_decisions(decision_id);
-- Moi timestamptz la thoi diem goc UTC; bao cao chuyen Asia/Kuala_Lumpur.
-- Capability: schema/policy/idempotency/emergency stop SPECIFIED, chua OPERATIONAL.

-- Khoa chat: bat RLS, thu hoi quyen mac dinh, chi service_role phia may chu.
-- Chinh sach doc cho quan tri vien se thiet ke o GATE 2, khong mo o ban nhap.
do $$
declare t text;
begin
  foreach t in array array['connector_campaigns','connector_invites',
    'connector_connections','connector_gift_grants','connector_events',
    'connector_daily_metrics','connector_suppression_list','connector_program_rounds',
    'connector_consents','connector_attributions','connector_campaign_memberships',
    'connector_budget_ledger','connector_budget_reservations','connector_approvals',
    'connector_payment_attempts','connector_reconciliations','connector_integration_events',
    'connector_policy_versions','connector_policy_decisions','connector_idempotency_keys',
    'connector_emergency_stops'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;
