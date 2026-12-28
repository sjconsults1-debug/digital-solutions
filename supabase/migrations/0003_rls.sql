-- ===========================================================================
-- 0003_rls.sql
-- Row Level Security. Every application table is locked down; access is granted
-- only through explicit policies. The browser uses the ANON/publishable key,
-- so these policies are the real security boundary (never rely on the UI).
-- ===========================================================================

alter table public.profiles  enable row level security;
alter table public.customers enable row level security;
alter table public.enquiries enable row level security;
alter table public.services  enable row level security;

-- ---------------------------------------------------------------------------
-- PROFILES
-- A user may read and update ONLY their own profile. No INSERT/DELETE policy
-- exists for clients, so profiles are created solely by the trigger in 0002.
-- The guard_admin_column trigger prevents self-promotion to is_admin.
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- ENQUIRIES
-- PUBLIC  (anon): may INSERT only. Cannot select, update or delete.
-- ADMIN   (authenticated + is_admin): full read/update/delete.
-- ---------------------------------------------------------------------------
drop policy if exists "enquiries_public_insert" on public.enquiries;
create policy "enquiries_public_insert"
  on public.enquiries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "enquiries_admin_select" on public.enquiries;
create policy "enquiries_admin_select"
  on public.enquiries for select
  to authenticated
  using (public.is_admin());

drop policy if exists "enquiries_admin_update" on public.enquiries;
create policy "enquiries_admin_update"
  on public.enquiries for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "enquiries_admin_delete" on public.enquiries;
create policy "enquiries_admin_delete"
  on public.enquiries for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- SERVICES
-- PUBLIC: may SELECT only ACTIVE services (drives the public website).
-- ADMIN : may SELECT all and perform all write operations.
-- Two SELECT policies are combined with OR, so admins see inactive rows too.
-- ---------------------------------------------------------------------------
drop policy if exists "services_public_select_active" on public.services;
create policy "services_public_select_active"
  on public.services for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "services_admin_select_all" on public.services;
create policy "services_admin_select_all"
  on public.services for select
  to authenticated
  using (public.is_admin());

drop policy if exists "services_admin_all" on public.services;
create policy "services_admin_all"
  on public.services for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- CUSTOMERS
-- ADMIN only. No policy for anon/authenticated non-admins => denied by default.
-- The trigger (SECURITY DEFINER) still populates customers on public inserts.
-- ---------------------------------------------------------------------------
drop policy if exists "customers_admin_all" on public.customers;
create policy "customers_admin_all"
  on public.customers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
