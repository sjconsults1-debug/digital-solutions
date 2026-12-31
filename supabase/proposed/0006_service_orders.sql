-- ===========================================================================
-- PROPOSED ONLY — NOT APPLIED TO THE DATABASE. REVISED AFTER SECURITY REVIEW.
-- Phase 8: Service Order Management & Customer Status Tracking
-- Target Supabase project ref: jhjwoknpzppkrzaefjpd
-- Requires: 0001_schema.sql, 0002_functions_triggers.sql,
--           0003_rls.sql, 0005_customer_enquiries.sql, and pgcrypto
--           (check: select extname, extnamespace::regnamespace
--                   from pg_extension where extname = 'pgcrypto';)
-- Do NOT run until the user explicitly approves this SQL.
--
-- Security revisions:
--   * SECURITY DEFINER functions pinned to pg_catalog, extensions, public
--     with all application objects schema-qualified (blocks search_path
--     shadowing / privilege escalation in projects where public is writable).
--   * Public tracking RPC: per-IP and per-reference rate limiting, input
--     validation, digest computed before row lookup (no reference-enumeration
--     timing signal), zero-row response on invalid credentials.
--   * Admin table access narrowed to SELECT + column-limited UPDATE; history
--     table made append-only; rate-limit table invisible to anon/authenticated.
--   * Access-code reset audit columns and GUC cleanup after status updates.
-- ===========================================================================

-- Defense in depth: prevent anon/authenticated from creating shadow objects in
-- public (newer Supabase projects already revoke this; safe to repeat).
revoke create on schema public from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. service_orders: one non-guessable order per customer_enquiry (UNIQUE).
--    access_code_hash stores only a SHA-256 digest of the customer's
--    40-bit verification code; plaintext is returned ONCE by the conversion
--    or reset RPC so the admin can share it with the customer.
-- ---------------------------------------------------------------------------
create table if not exists public.service_orders (
  id                    uuid primary key default gen_random_uuid(),
  order_reference       text not null unique
                        check (order_reference ~ '^SDS-ORD-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$'),
  access_code_hash      text not null check (access_code_hash ~ '^[a-f0-9]{64}$'),
  enquiry_id            uuid not null unique
                        references public.customer_enquiries (id) on delete restrict,
  customer_name         text not null check (char_length(trim(customer_name)) between 2 and 120),
  mobile_number         text not null check (mobile_number ~ '^[6-9][0-9]{9}$'),
  service_name          text not null check (char_length(trim(service_name)) between 2 and 160),
  state                 text,
  district              text,
  status                text not null default 'Pending'
                        check (status in (
                          'Pending', 'Documents Required', 'Documents Received',
                          'Processing', 'Submitted', 'Completed', 'Rejected', 'Cancelled'
                        )),
  pending_requirements  text check (pending_requirements is null or char_length(pending_requirements) <= 1000),
  internal_notes        text check (internal_notes is null or char_length(internal_notes) <= 2000),
  access_code_reset_at  timestamptz,
  access_code_reset_by  uuid references auth.users (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint documents_required_has_requirements check (
    status <> 'Documents Required'
    or (pending_requirements is not null and char_length(trim(pending_requirements)) > 0)
  )
);

create index if not exists idx_service_orders_created_at on public.service_orders (created_at desc);
create index if not exists idx_service_orders_status     on public.service_orders (status);
create index if not exists idx_service_orders_mobile     on public.service_orders (mobile_number);

drop trigger if exists trg_service_orders_updated on public.service_orders;
create trigger trg_service_orders_updated
  before update on public.service_orders
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 2. service_order_status_history: append-only audit log of every status change.
--    public_message is shown to the customer; internal_note is NEVER returned
--    by any public function. Neither anon nor authenticated may write to it.
-- ---------------------------------------------------------------------------
create table if not exists public.service_order_status_history (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.service_orders (id) on delete cascade,
  status         text not null
                 check (status in (
                   'Pending', 'Documents Required', 'Documents Received',
                   'Processing', 'Submitted', 'Completed', 'Rejected', 'Cancelled'
                 )),
  public_message text check (public_message is null or char_length(public_message) <= 1000),
  internal_note  text check (internal_note is null or char_length(internal_note) <= 2000),
  changed_by     uuid references auth.users (id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists idx_service_order_history_order
  on public.service_order_status_history (order_id, created_at);

create or replace function public.prevent_service_order_history_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog, extensions, public
as $$
begin
  raise exception 'Service order status history is append-only.';
end;
$$;

drop trigger if exists trg_service_order_history_immutable on public.service_order_status_history;
create trigger trg_service_order_history_immutable
  before update or delete on public.service_order_status_history
  for each row execute function public.prevent_service_order_history_mutation();

-- ---------------------------------------------------------------------------
-- 3. Automatic status history logging (INSERT + every real status change).
--    The transaction-local GUC 'sds.order_status_message' carries a
--    public-safe note set by update_service_order_status() and cleared after.
-- ---------------------------------------------------------------------------
create or replace function public.log_service_order_status()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_msg text := nullif(current_setting('sds.order_status_message', true), '');
begin
  if tg_op = 'INSERT' then
    insert into public.service_order_status_history (order_id, status, public_message, changed_by)
    values (new.id, new.status,
            coalesce(v_msg, 'Order created. Our team will review your request shortly.'),
            auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.service_order_status_history (order_id, status, public_message, changed_by)
    values (new.id, new.status, v_msg, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists trg_service_order_history on public.service_orders;
create trigger trg_service_order_history
  after insert or update of status on public.service_orders
  for each row execute function public.log_service_order_status();

-- ---------------------------------------------------------------------------
-- 4. Rate limiting for public tracking (DB-level; complement with edge/WAF
--    rate limiting and CAPTCHA before high-volume public launch).
--    Only hashed client-IP keys are stored, never raw IP addresses.
-- ---------------------------------------------------------------------------
create table if not exists public.order_tracking_rate_limits (
  bucket_key    text primary key,
  attempt_count integer not null default 0,
  window_start  timestamptz not null default now()
);

alter table public.order_tracking_rate_limits enable row level security;
revoke all on public.order_tracking_rate_limits from anon, authenticated;

create or replace function public.sds_client_ip_hash()
returns text
language plpgsql
stable
set search_path = pg_catalog, extensions, public
as $$
declare
  v_headers jsonb;
  v_ip text;
begin
  begin
    v_headers := current_setting('request.headers', true)::jsonb;
  exception when others then
    v_headers := '{}'::jsonb;
  end;
  v_ip := coalesce(
    nullif(pg_catalog.trim(v_headers->>'cf-connecting-ip'), ''),
    nullif(pg_catalog.split_part(pg_catalog.trim(v_headers->>'x-forwarded-for'), ',', 1), ''),
    nullif(pg_catalog.trim(v_headers->>'x-real-ip'), ''),
    'unknown'
  );
  return pg_catalog.encode(digest(v_ip, 'sha256'), 'hex');
end;
$$;

create or replace function public.sds_tracking_bucket_allowed(
  p_bucket_key text,
  p_max_attempts integer,
  p_window_minutes integer
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_row public.order_tracking_rate_limits%rowtype;
begin
  if p_bucket_key is null then return true; end if;

  -- Periodic cheap cleanup of expired buckets.
  if pg_catalog.random() < 0.01 then
    delete from public.order_tracking_rate_limits
     where window_start < now() - interval '1 hour';
  end if;

  select * into v_row
    from public.order_tracking_rate_limits
   where bucket_key = p_bucket_key
   for update;

  if not found then
    insert into public.order_tracking_rate_limits (bucket_key, attempt_count, window_start)
    values (p_bucket_key, 1, now())
    on conflict (bucket_key) do nothing;
    return true;
  end if;

  if now() - v_row.window_start > pg_catalog.make_interval(mins => p_window_minutes) then
    update public.order_tracking_rate_limits
       set attempt_count = 1, window_start = now()
     where bucket_key = p_bucket_key;
    return true;
  end if;

  if v_row.attempt_count >= p_max_attempts then
    return false;
  end if;

  update public.order_tracking_rate_limits
     set attempt_count = v_row.attempt_count + 1
   where bucket_key = p_bucket_key;
  return true;
end;
$$;

-- Internal helper: owner (postgres) retains EXECUTE; clients cannot call it directly.
revoke all on function public.sds_tracking_bucket_allowed(text, integer, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Strict RLS + least-privilege table grants.
--    No anon access to any table. Admins may SELECT orders and UPDATE only
--    status, pending_requirements and internal_notes; inserts, deletes and
--    changes to references/hashes/customer fields go through audited RPCs.
-- ---------------------------------------------------------------------------
alter table public.service_orders enable row level security;
alter table public.service_order_status_history enable row level security;

revoke all on public.service_orders from anon, authenticated;
revoke all on public.service_order_status_history from anon, authenticated;

grant select on public.service_orders to authenticated;
grant update (status, pending_requirements, internal_notes) on public.service_orders to authenticated;
grant select on public.service_order_status_history to authenticated;

drop policy if exists "service_orders_admin_all" on public.service_orders;
drop policy if exists "service_orders_admin_select" on public.service_orders;
create policy "service_orders_admin_select"
  on public.service_orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "service_orders_admin_update" on public.service_orders;
create policy "service_orders_admin_update"
  on public.service_orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "service_order_history_admin_all" on public.service_order_status_history;
drop policy if exists "service_order_history_admin_select" on public.service_order_status_history;
create policy "service_order_history_admin_select"
  on public.service_order_status_history for select
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- 6. Admin RPC: convert an enquiry into an order (atomic, duplicate-safe).
--    Returns the plaintext access_code ONCE; stores only its SHA-256 hash.
--    Locking the enquiry row serializes concurrent conversion attempts.
-- ---------------------------------------------------------------------------
create or replace function public.create_service_order_from_enquiry(p_enquiry_id uuid)
returns table (
  order_id        uuid,
  order_reference text,
  access_code     text,
  status          text,
  created_at      timestamptz,
  already_existed boolean
)
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_enq       public.customer_enquiries%rowtype;
  v_existing  public.service_orders%rowtype;
  v_ref       text;
  v_code      text;
  v_hex       text;
  v_order_id  uuid;
  v_attempt   integer := 0;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_enquiry_id is null then
    raise exception 'Enquiry ID is required.' using errcode = '22004';
  end if;

  select * into v_enq
    from public.customer_enquiries
   where id = p_enquiry_id
   for update;
  if not found then
    raise exception 'Enquiry not found.' using errcode = 'P0002';
  end if;

  select * into v_existing
    from public.service_orders
   where enquiry_id = p_enquiry_id;
  if found then
    return query select v_existing.id, v_existing.order_reference, null::text,
                        v_existing.status, v_existing.created_at, true;
    return;
  end if;

  -- 48-bit CSPRNG reference with up to 3 retries on the unlikely unique collision;
  -- 40-bit CSPRNG verification code, stored only as a SHA-256 digest.
  loop
    v_attempt := v_attempt + 1;
    v_hex  := pg_catalog.upper(pg_catalog.encode(gen_random_bytes(6), 'hex'));
    v_ref  := 'SDS-ORD-' || pg_catalog.substr(v_hex, 1, 4) || '-'
                         || pg_catalog.substr(v_hex, 5, 4) || '-'
                         || pg_catalog.substr(v_hex, 9, 4);
    v_code := pg_catalog.substr(pg_catalog.upper(pg_catalog.encode(gen_random_bytes(8), 'hex')), 1, 10);
    begin
      insert into public.service_orders
        (order_reference, access_code_hash, enquiry_id, customer_name, mobile_number,
         service_name, state, district, status)
      values
        (v_ref, pg_catalog.encode(digest(v_code, 'sha256'), 'hex'), v_enq.id, v_enq.full_name,
         v_enq.mobile_number, v_enq.service_name, v_enq.state, v_enq.district, 'Pending')
      returning id into v_order_id;
      exit;
    exception when unique_violation then
      if v_attempt >= 3 then
        raise exception 'Could not generate a unique order reference. Please retry.';
      end if;
    end;
  end loop;

  return query select v_order_id, v_ref, v_code, 'Pending'::text, now(), false;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Admin RPC: status transition with a public-safe customer message.
-- ---------------------------------------------------------------------------
create or replace function public.update_service_order_status(
  p_order_id             uuid,
  p_status               text,
  p_public_message       text default null,
  p_pending_requirements text default null
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_updated boolean;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_order_id is null then
    raise exception 'Order ID is required.' using errcode = '22004';
  end if;
  if p_status not in (
    'Pending', 'Documents Required', 'Documents Received',
    'Processing', 'Submitted', 'Completed', 'Rejected', 'Cancelled'
  ) then
    raise exception 'Invalid order status.' using errcode = '22023';
  end if;
  if p_public_message is not null and char_length(p_public_message) > 1000 then
    raise exception 'Public status message is too long.' using errcode = '22023';
  end if;
  if p_pending_requirements is not null and char_length(p_pending_requirements) > 1000 then
    raise exception 'Pending requirements are too long.' using errcode = '22023';
  end if;

  perform set_config('sds.order_status_message', coalesce(p_public_message, ''), true);
  update public.service_orders
     set status = p_status,
         pending_requirements = coalesce(p_pending_requirements, pending_requirements)
   where id = p_order_id;
  get diagnostics v_updated = row_count;
  -- Clear the transport GUC so a later statement in the same transaction
  -- cannot reuse this public message for a different status change.
  perform set_config('sds.order_status_message', '', true);
  return v_updated > 0;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Admin RPC: issue a new verification code if the customer lost theirs.
--    Returns the new plaintext code once, stores only its SHA-256 digest,
--    and records who/when for audit.
-- ---------------------------------------------------------------------------
create or replace function public.reset_order_access_code(p_order_id uuid)
returns text
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_code text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_order_id is null then
    raise exception 'Order ID is required.' using errcode = '22004';
  end if;

  v_code := pg_catalog.substr(
              pg_catalog.upper(pg_catalog.encode(gen_random_bytes(8), 'hex')), 1, 10);

  update public.service_orders
     set access_code_hash = pg_catalog.encode(digest(v_code, 'sha256'), 'hex'),
         access_code_reset_at = now(),
         access_code_reset_by = auth.uid()
   where id = p_order_id;
  if not found then
    raise exception 'Order not found.' using errcode = 'P0002';
  end if;
  return v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. PUBLIC RPC: customer order tracking. Requires BOTH the order reference
--    AND the verification code, with per-IP and per-reference rate limits.
--    Returns ONLY non-sensitive fields; invalid credentials or rate-limit
--    exceedance never reveal whether an order reference exists.
-- ---------------------------------------------------------------------------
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
  history              jsonb
)
language plpgsql
security definer
set search_path = pg_catalog, extensions, public
as $$
declare
  v_order      public.service_orders%rowtype;
  v_hist       jsonb;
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

  -- Strict input validation before any hashing or DB work.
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

  -- Compute the digest BEFORE looking up the reference so both existing and
  -- non-existing references perform the same cryptographic work.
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

  return query
    select v_order.order_reference, v_order.service_name, v_order.status,
           v_order.pending_requirements, v_order.created_at, v_order.updated_at, v_hist;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Function execution privileges (least privilege).
-- ---------------------------------------------------------------------------
revoke all on function public.create_service_order_from_enquiry(uuid) from public, anon, authenticated;
revoke all on function public.update_service_order_status(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.reset_order_access_code(uuid) from public, anon, authenticated;
revoke all on function public.get_service_order_tracking(text, text) from public, anon, authenticated;
revoke all on function public.sds_client_ip_hash() from public, anon, authenticated;

grant execute on function public.create_service_order_from_enquiry(uuid) to authenticated;
grant execute on function public.update_service_order_status(uuid, text, text, text) to authenticated;
grant execute on function public.reset_order_access_code(uuid) to authenticated;
grant execute on function public.get_service_order_tracking(text, text) to anon, authenticated;
