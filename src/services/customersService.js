import { readDemo, writeDemo } from './storage.js'

const KEY = 'sds_demo_customers'

const SEED_CUSTOMERS = [
  {
    id: 'demo-cust-1',
    name: 'Ravi Kumar (Demo)',
    phone: '9876500001',
    notes: 'Sample demo customer record.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: 'demo-cust-2',
    name: 'Meena Nair (Demo)',
    phone: '9876500002',
    notes: 'Prefers WhatsApp follow-up.',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(),
  },
]

function load() {
  const existing = readDemo(KEY, null)
  if (!existing) {
    writeDemo(KEY, SEED_CUSTOMERS)
    return SEED_CUSTOMERS
  }
  return existing
}

// Future Supabase table: public.customers
export async function listCustomers() {
  return [...load()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export async function upsertCustomerFromEnquiry({ name, phone }) {
  const list = load()
  const found = list.find((c) => c.phone === phone.trim())
  if (found) return found
  const record = {
    id: `demo-cust-${Date.now()}`,
    name: name.trim(),
    phone: phone.trim(),
    notes: '',
    created_at: new Date().toISOString(),
  }
  writeDemo(KEY, [record, ...list])
  return record
}

export async function updateCustomerNotes(id, notes) {
  const list = load()
  const next = list.map((c) => (c.id === id ? { ...c, notes } : c))
  writeDemo(KEY, next)
  return next.find((c) => c.id === id) || null
}
