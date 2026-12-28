-- ===========================================================================
-- 0005_customer_enquiries.sql
-- Smart Digital Solutions — production customer_enquiries table, constraints,
-- indexes, updated_at trigger, and strict Row Level Security (RLS).
-- Target Supabase project ref: jhjwoknpzppkrzaefjpd
-- Safe to run after 0001_schema.sql, 0002_functions_triggers.sql, 0003_rls.sql.
-- ===========================================================================

create table if not exists public.customer_enquiries (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null check (char_length(trim(full_name)) between 2 and 120),
  mobile_number    text not null check (mobile_number ~ '^[6-9][0-9]{9}$'),
  email            text check (email is null or email = '' or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  service_category text,
  service_name     text not null check (char_length(trim(service_name)) between 2 and 160),
  state            text,
  district         text,
  customer_message text check (customer_message is null or char_length(customer_message) <= 1000),
  status           text not null default 'New'
                   check (status in ('New', 'Contacted', 'In Progress', 'Completed', 'Rejected')),
  priority         text not null default 'Normal'
                   check (priority in ('Normal', 'High', 'Urgent')),
  source           text not null default 'Website'
                   check (source in ('Website', 'WhatsApp', 'Other')),
  internal_notes   text check (internal_notes is null or char_length(internal_notes) <= 2000),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Indexes for fast admin search, filtering, and newest-first pagination.
create index if not exists idx_cust_enq_created_at    on public.customer_enquiries (created_at desc);
create index if not exists idx_cust_enq_status        on public.customer_enquiries (status);
create index if not exists idx_cust_enq_priority      on public.customer_enquiries (priority);
create index if not exists idx_cust_enq_service_name  on public.customer_enquiries (service_name);
create index if not exists idx_cust_enq_mobile_number on public.customer_enquiries (mobile_number);

-- Reuse public.touch_updated_at() from 0002_functions_triggers.sql
drop trigger if exists trg_customer_enquiries_updated on public.customer_enquiries;
create trigger trg_customer_enquiries_updated
  before update on public.customer_enquiries
  for each row execute function public.touch_updated_at();

-- Enable Row Level Security
alter table public.customer_enquiries enable row level security;

-- PUBLIC (anon): INSERT only (must pass all CHECK constraints above).
-- Anonymous visitors CANNOT select, update, or delete any customer enquiries.
drop policy if exists "customer_enquiries_public_insert" on public.customer_enquiries;
create policy "customer_enquiries_public_insert"
  on public.customer_enquiries for insert
  to anon, authenticated
  with check (status = 'New' and priority = 'Normal');

-- ADMIN (authenticated + public.is_admin() = true): full management access.
drop policy if exists "customer_enquiries_admin_select" on public.customer_enquiries;
create policy "customer_enquiries_admin_select"
  on public.customer_enquiries for select
  to authenticated
  using (public.is_admin());

drop policy if exists "customer_enquiries_admin_update" on public.customer_enquiries;
create policy "customer_enquiries_admin_update"
  on public.customer_enquiries for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "customer_enquiries_admin_delete" on public.customer_enquiries;
create policy "customer_enquiries_admin_delete"
  on public.customer_enquiries for delete
  to authenticated
  using (public.is_admin());
