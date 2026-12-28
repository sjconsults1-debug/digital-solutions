# Demo Mode & Future Supabase Integration Guide

This project currently runs in **local DEMO MODE** with no external database or authentication required.

## Data-Service Layer (`src/services/`)

All UI components stay decoupled from storage by calling async functions in `src/services/`:

| Module | Functions | Future Supabase Table |
|---|---|---|
| `enquiriesService.js` | `listEnquiries`, `createEnquiry`, `updateEnquiry`, `clearDemoEnquiries` | `public.enquiries` (`id`, `name`, `phone`, `service`, `message`, `consent`, `status`, `internal_notes`, `customer_id`, `created_at`, `updated_at`) |
| `customersService.js` | `listCustomers`, `upsertCustomerFromEnquiry`, `updateCustomerNotes` | `public.customers` (`id`, `name`, `phone`, `notes`, `created_at`) |
| `servicesService.js` | `listServices`, `saveService`, `toggleServiceActive` | `public.services` (`id`, `title`, `category`, `description`, `required_documents`, `eligibility`, `processing_time`, `fee`, `is_active`, `created_at`) |
| `faqsService.js` | `listFaqs`, `saveFaq`, `deleteFaq` | `public.faqs` (`id`, `question`, `answer`, `keywords`, `is_active`) |
| `adminUsersService.js` | `getCurrentAdminDemo` | `public.profiles` (`id`, `email`, `is_admin`, `created_at`) |

## Demo-Only Limitations

- Data is stored only in browser `localStorage` (not encrypted, not synced, not permanent).
- `/admin` has **no authentication** in demo mode — never use with real customer data.
- `Chatbot.jsx` uses a **rule-based keyword matcher** (`defaultRuleBasedReply`), not a live AI model. Pass a custom `replyProvider(message, faqs, services)` prop to connect an AI API or AnythingLLM later.
- WhatsApp uses click-to-chat (`https://wa.me/917411299974`). Messages are not automatically sent.

## Connecting Supabase Later (Stage 3)

1. Create a Supabase project and run the SQL migrations in `supabase/migrations/` in order (`0001` → `0004`).
2. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Replace the `localStorage` calls inside `src/services/*Service.js` with Supabase client queries.
4. Re-enable `AuthContext`, `AdminLogin`, and `AdminDashboard` (see `SUPABASE_SETUP.md`).
