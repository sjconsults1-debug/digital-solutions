# Smart Digital Solutions — starter website

A responsive React + Vite starter for a digital-services business.

## Run locally

1. Install Node.js LTS from https://nodejs.org/
2. Extract this ZIP.
3. Open the extracted folder in VS Code.
4. Open a terminal in the project folder and run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (normally http://localhost:5173).

To create a production build:

```bash
npm run build
```

## What's included

- Responsive English-language landing page
- Service categories and service search
- Enquiry form that opens WhatsApp with a prefilled message
- FAQ chatbot demo with preset answers
- Local-only enquiry preview panel
- Privacy and government-approval disclaimers

## Important limitations — not production-ready yet

- The chatbot currently uses simple local FAQ matching. It is NOT connected to AnythingLLM or a live AI model.
- The admin preview stores demo enquiries in the current browser's localStorage. It is NOT secure, shared, backed up, or suitable for real customer records.
- The WhatsApp link opens a prefilled message but does not yet target your business number.
- No customer login, file uploads, payment collection, or real application tracking is implemented.
- Do not collect Aadhaar numbers, OTPs, passwords, or identity documents through this demo.

## Next integration steps

1. Create a Supabase project and configure authentication, database tables, Row Level Security and server-side validation.
2. Replace localStorage lead storage with authenticated Supabase writes.
3. Configure a verified WhatsApp business contact number.
4. Deploy AnythingLLM Docker on a separate server and configure a restricted public embed. Keep the LLM/API credentials server-side.
5. Add admin-only service management, customer records and status tracking.
6. Add a privacy notice, retention policy, backups and access controls before accepting real customer data.

## Free-tier note

Free tiers and their limits can change. Supabase Free projects may pause after inactivity. Hosting provider terms also apply. Check current provider pricing before launch.
