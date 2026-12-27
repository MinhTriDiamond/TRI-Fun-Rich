-- LUMIEL Agent Core - SQL NHAP DE REVIEW, CHUA CHAY MIGRATION, KHONG AP PRODUCTION.
-- Muc dich: luu run/step/approval/memory/budget/audit khi thay InMemoryStore bang Supabase.
-- Nguyen tac: RLS bat, thu hoi public/anon/authenticated, chi backend service_role truy cap
-- qua Pages Functions sau khi co xac thuc quan tri. Khong luu khoa API trong database.
-- Ma id do Agent sinh dang text (run_..., approval_...) de adapter REST ghi truc tiep.
-- Giai doan 2 bo sung: policy_reason, approval_id o agent_steps; chi muc trang thai/thoi gian;
-- GRANT ro rang cho service_role theo quy dinh bang moi cua Supabase.

create table if not exists public.agent_runs (
  id text primary key,
  idempotency_key text not null unique,
  goal_title text not null,
  goal_description text not null default '',
  requested_by text not null,
  room text,
  status text not null check (status in
    ('running','completed','awaiting_approval','denied','blocked_budget','failed')),
  provider_name text not null,
  estimated_cost_usd numeric(12,6) not null default 0 check (estimated_cost_usd >= 0),
  summary text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.agent_steps (
  id text primary key,
  run_id text not null references public.agent_runs(id) on delete cascade,
  step_key text not null,
  title text not null,
  action_kind text not null,
  tool_name text,
  input jsonb not null default '{}'::jsonb,
  status text not null check (status in
    ('pending','completed','awaiting_approval','denied','skipped_duplicate','failed')),
  policy_decision_id text,
  policy_verdict text check (policy_verdict in ('ALLOW','REVIEW','DENY')),
  policy_version text,
  policy_reason text,
  approval_id text,
  output jsonb,
  error text,
  created_at timestamptz not null default now(),
  unique (run_id, step_key)
);

create table if not exists public.agent_approvals (
  id text primary key,
  run_id text not null references public.agent_runs(id) on delete cascade,
  step_key text not null,
  action_kind text not null,
  title text not null,
  detail text not null,
  policy_version text not null,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','expired')),
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_memory (
  id text primary key,
  scope text not null,
  content text not null,
  source text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_budget_ledger (
  id text primary key,
  run_id text references public.agent_runs(id) on delete set null,
  provider_name text not null,
  estimated_cost_usd numeric(12,6) not null check (estimated_cost_usd >= 0),
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.agent_audit_events (
  id text primary key,
  run_id text references public.agent_runs(id) on delete cascade,
  event_type text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists agent_steps_run_idx on public.agent_steps(run_id);
create index if not exists agent_approvals_status_idx on public.agent_approvals(status);
create index if not exists agent_memory_scope_idx on public.agent_memory(scope);
create index if not exists agent_budget_ledger_created_idx
  on public.agent_budget_ledger(created_at);
create index if not exists agent_audit_run_idx on public.agent_audit_events(run_id);
create index if not exists agent_runs_status_started_idx
  on public.agent_runs(status, started_at desc);
create index if not exists agent_steps_status_idx on public.agent_steps(status);
create index if not exists agent_approvals_pending_idx
  on public.agent_approvals(created_at) where status = 'pending';
create index if not exists agent_memory_scope_created_idx
  on public.agent_memory(scope, created_at desc);
create index if not exists agent_audit_created_idx
  on public.agent_audit_events(created_at desc);

-- Khoa chat: bat RLS, khong tao policy cho anon/authenticated, thu hoi quyen mac dinh.
-- Backend service_role (chi o Pages Functions phia server) moi doc/ghi duoc.
do $$
declare t text;
begin
  foreach t in array array[
    'agent_runs','agent_steps','agent_approvals',
    'agent_memory','agent_budget_ledger','agent_audit_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

-- Kho kien thuc rieng cua LUMIEL (giai doan 2, van la SQL NHAP, chua chay migration).
-- Chi nguon status='approved' va co approved_by moi duoc tim thay nhu kien thuc chinh thuc.
create table if not exists public.knowledge_sources (
  id text primary key,
  title text not null,
  kind text not null check (kind in
    ('constitution','master_instructions','cha_be_ly_guidance','fun_document',
     'urantia','angel_ai_shared','other')),
  origin text not null,
  version text not null,
  approved_by text,
  approved_at timestamptz,
  urantia_paper_section text,
  status text not null default 'pending_review'
    check (status in ('pending_review','approved','rejected','retired')),
  ingested_at timestamptz not null default now(),
  check (status <> 'approved' or approved_by is not null)
);

create table if not exists public.knowledge_chunks (
  id text primary key,
  source_id text not null references public.knowledge_sources(id) on delete cascade,
  chunk_text text not null,
  locator text,
  created_at timestamptz not null default now()
);

create index if not exists knowledge_sources_status_idx
  on public.knowledge_sources(status, kind);
create index if not exists knowledge_chunks_source_idx
  on public.knowledge_chunks(source_id);

do $$
declare t text;
begin
  foreach t in array array['knowledge_sources','knowledge_chunks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;
