import { readDemo, writeDemo } from './storage.js'

const KEY = 'sds_demo_enquiries'

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Interested', 'In Progress', 'Completed', 'Rejected']

const SEED_ENQUIRIES = [
  {
    id: 'demo-enq-1',
    name: 'Ravi Kumar (Demo)',
    phone: '9876500001',
    service: 'PAN Card Application',
    message: 'Need assistance with a new PAN card application.',
    consent: true,
    status: 'New',
    internal_notes: 'Sample demo enquiry — not real customer data.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 'demo-enq-2',
    name: 'Meena Nair (Demo)',
    phone: '9876500002',
    service: 'MSME / Udyam Registration',
    message: 'Looking to register a small tailoring business.',
    consent: true,
    status: 'In Progress',
    internal_notes: 'Requested document checklist via WhatsApp.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 28).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: 'demo-enq-3',
    name: 'Suresh Gowda (Demo)',
    phone: '9876500003',
    service: 'Passport Application',
    message: 'Renewal enquiry for passport.',
    consent: true,
    status: 'Completed',
    internal_notes: 'Appointment checklist shared. Demo record.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    updated_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
]

function load() {
  const existing = readDemo(KEY, null)
  if (!existing) {
    writeDemo(KEY, SEED_ENQUIRIES)
    return SEED_ENQUIRIES
  }
  return existing
}

// Future Supabase table: public.enquiries
export async function listEnquiries() {
  return [...load()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export async function createEnquiry({ name, phone, service, message, consent }) {
  const list = load()
  const now = new Date().toISOString()
  const record = {
    id: `demo-enq-${Date.now()}`,
    name: name.trim(),
    phone: phone.trim(),
    service,
    message: (message || '').trim(),
    consent: Boolean(consent),
    status: 'New',
    internal_notes: '',
    created_at: now,
    updated_at: now,
  }
  writeDemo(KEY, [record, ...list])
  return record
}

export async function updateEnquiry(id, patch) {
  const list = load()
  const next = list.map((item) =>
    item.id === id
      ? { ...item, ...patch, updated_at: new Date().toISOString() }
      : item,
  )
  writeDemo(KEY, next)
  return next.find((item) => item.id === id) || null
}

export async function clearDemoEnquiries() {
  writeDemo(KEY, [])
}
