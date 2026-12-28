-- ===========================================================================
-- 0001_schema.sql
-- Smart Digital Solutions — core tables, indexes and constraints.
-- Apply in order. Safe to re-run (uses IF NOT EXISTS / CREATE TABLE IF).
-- ===========================================================================

-- UUID generation (Supabase ships pgcrypto by default; ensure it is present).
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user. The single administrator gets is_admin=true,
-- set manually via the Supabase Dashboard (service role), never from the app.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- customers: canonical person record. Enquiries link to a customer by phone so
-- we avoid duplicating name/phone across many enquiry rows.
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text not null unique,
  email       text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- enquiries: public submissions. status is constrained to the workflow values.
-- customer_id is populated automatically by a trigger (see 0002).
-- ---------------------------------------------------------------------------
create table if not exists public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text not null,
  service     text not null,
  message     text,
  status      text not null default 'New',
  customer_id uuid references public.customers (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint enquiries_status_check
    check (status in ('New','Contacted','In Progress','Completed','Rejected'))
);

-- ---------------------------------------------------------------------------
-- services: admin-managed catalogue. is_active controls public visibility.
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  category    text not null,
  description text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes for common admin queries and public inserts.
-- ---------------------------------------------------------------------------
create index if not exists idx_enquiries_phone        on public.enquiries (phone);
create index if not exists idx_enquiries_status       on public.enquiries (status);
create index if not exists idx_enquiries_created_at   on public.enquiries (created_at desc);
create index if not exists idx_enquiries_customer     on public.enquiries (customer_id);
create index if not exists idx_services_category      on public.services (category);
create index if not exists idx_services_active        on public.services (is_active);
create index if not exists idx_customers_phone        on public.customers (phone);
