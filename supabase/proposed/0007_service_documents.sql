-- ===========================================================================
-- PROPOSED ONLY — NOT APPLIED TO THE DATABASE.
-- Phase 9: Service-wise Required Documents Management
-- Target Supabase project ref: jhjwoknpzppkrzaefjpd
--
-- REQUIRES (apply in this order, as `postgres`):
--   0001_schema.sql, 0002_functions_triggers.sql, 0003_rls.sql,
--   0005_customer_enquiries.sql, 0006_service_orders.sql (PROPOSED, Phase 8)
-- Phase 7/9 order-document tracking references public.service_orders, and the
-- tracking function replaced in section 6 reuses the rate-limit helpers
-- created by 0006. Do NOT run this file before 0006 has been applied.
--
-- ACCURACY: this file creates NO checklist rows. Requirements are never
-- seeded or assumed — an administrator adds only entries verified against
-- official sources. The public UI labels every checklist "indicative".
--
-- SECURITY (same hardening pattern as the revised 0006):
--   * Requirements: public may SELECT active rows only; every write is
--     restricted to authenticated admins via public.is_admin().
--   * Order documents: admin-only (no anon access at all). Customers see
--     pending document NAMES only through the authenticated tracking
--     function in section 6, which still requires order reference +
--     verification code and the 0006 rate limiting.
--   * No customer personal/sensitive document data is stored here: receipt
--     rows hold only a snapshot document name and a staff-recorded
--     received/pending flag (receipt != official verification).
-- ===========================================================================

-- Defense in depth (safe to repeat; also done in 0006).
revoke create on schema public from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. service_document_requirements: admin-configured checklist entries.
--    Linked three ways to match this app's existing architecture:
--      service_id   -> public.services (Supabase catalogue, when present)
--      service_slug -> stable slug (static/demo catalogue, e.g. 'pan-apply')
--      service_name -> denormalised title (orders/enquiries store names)
--    Rows may be scoped to one state (default 'All India') and one applicant
--    category ('all' | 'adult' | 'minor') so variations are supported.
-- ---------------------------------------------------------------------------
create table if not exists public.service_document_requirements (
  id                uuid primary key default gen_random_uuid(),
  service_id        uuid references public.services (id) on delete cascade,
  service_slug      text check (service_slug is null or char_length(service_slug) between 1 and 80),
  service_name      text not null check (char_length(trim(service_name)) between 2 and 160),
  document_name     text not null check (char_length(trim(document_name)) between 2 and 120),
  description       text check (description is null or char_length(description) <= 1000),
  is_mandatory      boolean not null default true,
  display_order     integer not null default 0 check (display_order between 0 and 9999),
  is_active         boolean not null default true,
  applicable_state  text not null default 'All India'
                    check (char_length(trim(applicable_state)) between 2 and 60),
  applicant_category text not null default 'all'
                    check (applicant_category in ('all', 'adult', 'minor')),
  last_reviewed_on  date check (last_reviewed_on is null or last_reviewed_on <= current_date),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- A row must carry at least one structured link plus the display name.
  constraint service_document_requires_link check (
    service_id is not null or service_slug is not null
  )
);

create index if not exists idx_svc_doc_service_id
  on public.service_document_requirements (service_id, display_order);
create index if not exists idx_svc_doc_service_slug
  on public.service_document_requirements (service_slug, display_order);
create index if not exists idx_svc_doc_service_name
  on public.service_document_requirements (service_name, display_order);
create index if not exists idx_svc_doc_active
  on public.service_document_requirements (is_active)
  where is_active;

drop trigger if exists trg_service_document_requirements_updated
  on public.service_document_requirements;
create trigger trg_service_document_requirements_updated
  before update on public.service_document_requirements
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 2. service_order_documents: staff-recorded receipt per order.
--    receipt_status is 'pending' or 'received' ONLY. "Received" means our
--    staff recorded receiving the document from the customer; it is NOT an
--    official verification by any government/issuing authority.
--    requirement_name/is_mandatory/display_order are snapshots so history
--    survives later edits/deactivation of the checklist entry.
-- ---------------------------------------------------------------------------
create table if not exists public.service_order_documents (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.service_orders (id) on delete cascade,
  requirement_id    uuid references public.service_document_requirements (id) on delete set null,
  requirement_name  text not null check (char_length(trim(requirement_name)) between 2 and 120),
  is_mandatory      boolean not null default true,
  display_order     integer not null default 0 check (display_order between 0 and 9999),
  receipt_status    text not null default 'pending'
                    check (receipt_status in ('pending', 'received')),
  received_at       timestamptz,
  received_by       uuid references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint service_order_doc_receipt_consistency check (
    (receipt_status = 'received' and received_at is not null)
    or (receipt_status = 'pending' and received_at is null)
  )
);

-- One receipt row per (order, checklist entry); PostgreSQL treats NULL
-- requirement_id values as distinct, which only occurs after a checklist
-- entry is deleted (the snapshot name row is retained for audit).
create unique index if not exists uq_service_order_documents_order_req
  on public.service_order_documents (order_id, requirement_id);

create index if not exists idx_service_order_documents_order
  on public.service_order_documents (order_id, display_order);
create index if not exists idx_service_order_documents_requirement
  on public.service_order_documents (requirement_id);

drop trigger if exists trg_service_order_documents_updated
  on public.service_order_documents;
create trigger trg_service_order_documents_updated
  before update on public.service_order_documents
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 3. RLS + least-privilege grants.
--    Requirements: anon/authenticated may SELECT active rows only (RLS below
--    enforces this even though the table grant allows SELECT); ALL writes
--    require public.is_admin(). Inactive rows are admin-visible only.
--    Order documents: no anon access; select/insert/update/delete require
--    public.is_admin() (authenticated role + RLS policy).
-- ---------------------------------------------------------------------------
alter table public.service_document_requirements enable row level security;
alter table public.service_order_documents          enable row level security;

revoke all on public.service_document_requirements from anon, authenticated;
revoke all on public.service_order_documents          from anon, authenticated;

grant select on public.service_document_requirements to anon, authenticated;
grant select, insert, update, delete on public.service_document_requirements to authenticated;
grant select, insert, update, delete on public.service_order_documents to authenticated;

drop policy if exists "svc_doc_public_select_active" on public.service_document_requirements;
create policy "svc_doc_public_select_active"
  on public.service_document_requirements for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "svc_doc_admin_select_all" on public.service_document_requirements;
create policy "svc_doc_admin_select_all"
  on public.service_document_requirements for select
  to authenticated
  using (public.is_admin());

drop policy if exists "svc_doc_admin_insert" on public.service_document_requirements;
create policy "svc_doc_admin_insert"
  on public.service_document_requirements for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "svc_doc_admin_update" on public.service_document_requirements;
create policy "svc_doc_admin_update"
  on public.service_document_requirements for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "svc_doc_admin_delete" on public.service_document_requirements;
create policy "svc_doc_admin_delete"
  on public.service_document_requirements for delete
  to authenticated
  using (public.is_admin());

drop policy if exists "svc_order_doc_admin_all" on public.service_order_documents;
create policy "svc_order_doc_admin_all"
  on public.service_order_documents for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. (No seed data on purpose.)
--    To add the first checklist entry, use Admin → Required Documents after
--    applying this file, or run a reviewed INSERT yourself, e.g. (template
--    only — replace placeholders with a requirement you have verified
--    against the official source, and set last_reviewed_on to that date):
--
--    insert into public.service_document_requirements
--      (service_name, service_slug, document_name, description,
--       is_mandatory, display_order, applicable_state, applicant_category,
--       last_reviewed_on)
--    values
--      ('<exact service title>', '<slugified-title>',
--       '<verified document name>', '<plain-language instruction>',
--       true, 10, 'All India', 'all', '<YYYY-MM-DD>');
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- 5. Customer tracking: extend the 0006 function with pending document names.
--    Same credentials (reference + code), same per-IP / per-reference rate
--    limiting, same digest-before-lookup behaviour as 0006 — plus a
--    pending_documents list containing ONLY snapshot document names and
--    mandatory flags for rows still 'pending'. No staff/receipt metadata,
--    no internal notes, and no other order's data are ever returned.
--    The return type gains a column, so the function is dropped first.
-- ---------------------------------------------------------------------------
drop function if exists public.get_service_order_tracking(text, text);

create or replace function public.get_service_order_tracking(
  p_order_reference text,
  p_access_code     text
)
returns table (
  order_reference      text,
  service_name         text,
  status               text,
  pending_requirements text,
  created_at           timestamptz,
  updated_at           timestamptz,
  history              jsonb,
  pending_documents    jsonb
)
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_order      public.service_orders%rowtype;
  v_hist       jsonb;
  v_pending    jsonb;
  v_ref        text;
  v_code       text;
  v_code_hash  text;
  v_client_key text;
begin
  if p_order_reference is null or p_access_code is null then
    return;
  end if;

  v_ref  := pg_catalog.upper(pg_catalog.trim(p_order_reference));
  v_code := pg_catalog.upper(pg_catalog.trim(p_access_code));

  -- Strict input validation before any hashing or DB work (as in 0006).
  if v_ref !~ '^SDS-ORD-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$'
     or v_code !~ '^[A-F0-9]{10}$' then
    return;
  end if;

  v_client_key := public.sds_client_ip_hash();
  if not public.sds_tracking_bucket_allowed(v_client_key, 30, 5)
     or not public.sds_tracking_bucket_allowed(v_client_key || ':' || v_ref, 8, 5) then
    raise exception 'Too many tracking attempts. Please try again in a few minutes.'
      using errcode = 'P0001';
  end if;

  -- Digest before lookup: no reference-enumeration timing signal (as in 0006).
  v_code_hash := pg_catalog.encode(digest(v_code, 'sha256'), 'hex');

  select * into v_order
    from public.service_orders
   where order_reference = v_ref;
  if not found or v_order.access_code_hash <> v_code_hash then
    return;
  end if;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'status', h.status,
             'public_message', h.public_message,
             'created_at', h.created_at
           ) order by h.created_at
         ), '[]'::jsonb)
    into v_hist
    from public.service_order_status_history h
   where h.order_id = v_order.id;

  -- Public-facing pending document names only (snapshot data, no PII,
  -- no received_by/internal metadata), in checklist order.
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'document_name', d.requirement_name,
             'is_mandatory', d.is_mandatory
           ) order by d.display_order, d.created_at
         ), '[]'::jsonb)
    into v_pending
    from public.service_order_documents d
   where d.order_id = v_order.id
     and d.receipt_status = 'pending';

  return query
    select v_order.order_reference, v_order.service_name, v_order.status,
           v_order.pending_requirements, v_order.created_at, v_order.updated_at,
           v_hist, v_pending;
end;
$$;

revoke all on function public.get_service_order_tracking(text, text) from public, anon, authenticated;
grant execute on function public.get_service_order_tracking(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. Verification queries to run after applying (expected results):
--    select count(*) from public.service_document_requirements;        -- 0 initially
--    select polname, polcmd from pg_policy
--     where polrelid = 'public.service_document_requirements'::regclass;
--    -- expect public select-active + admin select/insert/update/delete only.
--    select polname, polcmd from pg_policy
--     where polrelid = 'public.service_order_documents'::regclass;
--    -- expect one admin-only policy; no anon policy.
-- ---------------------------------------------------------------------------
