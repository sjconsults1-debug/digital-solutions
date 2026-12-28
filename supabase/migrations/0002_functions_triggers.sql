-- ===========================================================================
-- 0002_functions_triggers.sql
-- Helper functions, RLS-safe triggers and the administrator-protection guard.
-- ===========================================================================

-- is_admin(): SECURITY DEFINER so it can read profiles without triggering RLS
-- recursion. search_path pinned to public to avoid privilege escalation.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_admin = true
  );
$$;

-- Auto-create a profile row whenever an auth user is created (used when the
-- administrator is created manually in the Dashboard). New profiles are NOT
-- administrators by default.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, is_admin)
  values (new.id, new.email, false)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at maintenance for mutable tables.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_enquiries_updated on public.enquiries;
create trigger trg_enquiries_updated
  before update on public.enquiries
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_services_updated on public.services;
create trigger trg_services_updated
  before update on public.services
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_customers_updated on public.customers;
create trigger trg_customers_updated
  before update on public.customers
  for each row execute function public.touch_updated_at();

-- sync_customer_from_enquiry(): runs as SECURITY DEFINER so the public INSERT
-- (performed with the anon key) can still create/link a customer row even
-- though customers has no anon policy. Deduplicates by phone.
create or replace function public.sync_customer_from_enquiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_customer_id uuid;
begin
  select id into v_customer_id from public.customers where phone = new.phone limit 1;
  if v_customer_id is null then
    insert into public.customers (name, phone)
    values (new.name, new.phone)
    returning id into v_customer_id;
  else
    update public.customers
      set name = coalesce(nullif(public.customers.name, ''), new.name),
          updated_at = now()
    where id = v_customer_id;
  end if;
  new.customer_id = v_customer_id;
  return new;
end;
$$;

drop trigger if exists trg_enquiry_sync_customer on public.enquiries;
create trigger trg_enquiry_sync_customer
  before insert on public.enquiries
  for each row execute function public.sync_customer_from_enquiry();

-- guard_admin_column(): block any client-side attempt to change is_admin.
-- Service-role / Dashboard writes (auth.uid() is null) are permitted so the
-- administrator can be promoted out-of-band. Frontend users (auth.uid() not
-- null) can never promote themselves.
create or replace function public.guard_admin_column()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (old.is_admin is distinct from new.is_admin) and (auth.uid() is not null) then
    raise exception 'Changing administrator privileges from the client is not allowed.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_admin on public.profiles;
create trigger trg_guard_admin
  before update on public.profiles
  for each row execute function public.guard_admin_column();
