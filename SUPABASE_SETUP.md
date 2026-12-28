# Smart Digital Solutions — Stage 2 Setup & Security Guide

This guide covers configuring **Supabase**, **Row Level Security (RLS)**, the **single administrator account**, local development, and production deployment.

> **Honest status note:** Because no live Supabase project credentials (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`) were provided in this environment, the app currently runs in **demo fallback mode** (static services, local-only enquiry preview). Once you add your `.env` values and run the migrations below, it connects directly to Supabase.

---

## 1. Environment Variables

Copy `.env.example` to `.env` in the project root:

```bash
cp .env.example .env
```

Fill in the values from **Supabase Dashboard → Project Settings → API**:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

**Critical security rule:**
- Only put the **publishable / anon** key in `.env`.
- **Never** put the `service_role` key in any `VITE_` variable or frontend file.
- `.env` must remain gitignored (do not commit credentials).

---

## 2. Database Migrations

Open **Supabase Dashboard → SQL Editor** and run the four migration files in order:

1. `supabase/migrations/0001_schema.sql` — Creates `profiles`, `customers`, `enquiries`, `services`, constraints, and indexes.
2. `supabase/migrations/0002_functions_triggers.sql` — Creates:
   - `public.is_admin()` (`SECURITY DEFINER`)
   - `handle_new_user()` trigger on `auth.users` (creates profile with `is_admin = false`)
   - `touch_updated_at()` triggers
   - `sync_customer_from_enquiry()` trigger (deduplicates customers by `phone` on public insert)
   - `guard_admin_column()` trigger (blocks clients from changing `is_admin`)
3. `supabase/migrations/0003_rls.sql` — Enables RLS and applies strict policies on all four tables.
4. `supabase/migrations/0004_seed.sql` — Seeds the initial active services catalogue.

---

## 3. Create the Single Administrator Account

1. **Disable public registration**
   - In **Supabase Dashboard → Authentication → Providers → Email**, disable **Confirm email** only if desired, and under **Authentication → Sign In / Up**, turn **off** "Allow new users to sign up".
2. **Create the admin user privately**
   - Go to **Authentication → Users → Add user → Create new user**.
   - Enter your private email and a strong password.
   - The `on_auth_user_created` trigger automatically inserts a row in `public.profiles` with `is_admin = false`.
3. **Promote only that user to administrator**
   - In **SQL Editor**, run:
     ```sql
     update public.profiles
     set is_admin = true
     where email = 'YOUR_ADMIN_EMAIL@example.com';
     ```
   - Verify:
     ```sql
     select id, email, is_admin from public.profiles;
     ```

---

## 4. Database Security & RLS Summary

| Table | Public (`anon`) | Normal authenticated user | Administrator (`is_admin = true`) |
|---|---|---|---|
| `profiles` | No access | Select/update own row only (`is_admin` locked by trigger) | Select/update own row only |
| `enquiries` | **INSERT only** | No read/update/delete | Full read/update/delete |
| `services` | SELECT active only | SELECT active only | Full CRUD (active & inactive) |
| `customers` | No access | No access | Full CRUD |

Additional safeguards:
- `guard_admin_column()` raises an exception if any authenticated client (`auth.uid() is not null`) attempts to modify `is_admin`.
- All frontend role checks are UX-only; PostgreSQL RLS is the real security boundary.
- No Aadhaar numbers, OTPs, passwords, or identity documents are collected.
- WhatsApp integration uses `https://wa.me/917411299974` click-to-chat only (no paid Business API, no claim of automatic delivery).

---

## 5. Local Installation

```bash
npm install
cp .env.example .env   # add your Supabase URL and anon key
npm run dev
```

- Public website: `http://localhost:5173/`
- Admin console: `http://localhost:5173/admin`

---

## 6. Production Build & Deployment

```bash
npm run build
```

Deploy the `dist/` folder to a free static host (e.g., Vercel, Netlify, or Cloudflare Pages):
1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment variable settings.
2. Configure SPA rewrite so `/admin` serves `index.html`:
   - **Netlify**: add `_redirects` with `/* /index.html 200`
   - **Vercel**: add `vercel.json` with a rewrite from `/(.*)` to `/index.html`
3. Before public launch, add anti-spam protection (e.g. Cloudflare Turnstile or hCaptcha) on the enquiry form.

---

## 7. Testing Report

| Test | Description | Status | Notes |
|---|---|---|---|
| Build | `npm run build` succeeds | **Passed** | Verified with Vite 8.4.6 (`dist/` built in 428ms) |
| TEST 1 | Anonymous customer submits enquiry to Supabase | **Pending** | Requires live Supabase `.env` & migrations |
| TEST 2 | Anonymous customer cannot read enquiries | **Pending** | Enforced by `0003_rls.sql`; verify on live project |
| TEST 3 | Anonymous customer cannot update/delete enquiries | **Pending** | Enforced by `0003_rls.sql`; verify on live project |
| TEST 4 | Administrator can log in | **Pending** | Requires live Supabase admin user |
| TEST 5 | Administrator can view all enquiries | **Pending** | Requires live Supabase admin user |
| TEST 6 | Administrator can update enquiry statuses | **Pending** | Requires live Supabase admin user |
| TEST 7 | Normal authenticated user blocked from admin data | **Pending** | Enforced by `is_admin()` RLS & `AdminLogin` gate |
| TEST 8 | Administrator can log out | **Pending** | Requires live Supabase session |
| TEST 9 | WhatsApp opens `+91 7411299974` | **Implemented** | `WHATSAPP_NUMBER = '917411299974'` in `src/config.js` |
| TEST 10 | Website responsive on desktop & mobile | **Implemented** | Responsive CSS breakpoints in `src/index.css` |
