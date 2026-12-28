import { supabase, isSupabaseConfigured } from './supabaseClient.js'
import { services as staticServices } from '../data/services.js'

// ---------------------------------------------------------------------------
// PUBLIC queries
// ---------------------------------------------------------------------------

// Returns active services from Supabase when configured, otherwise the curated
// static list. Never throws — falls back to static on any error.
export async function getPublicServices() {
  if (!isSupabaseConfigured) return staticServices
  try {
    const { data, error } = await supabase
      .from('services')
      .select('id, title, category, description')
      .eq('is_active', true)
    if (error) throw error
    if (!data || data.length === 0) return staticServices
    return data.map((s) => ({
      id: s.id,
      name: s.title,
      category: s.category,
      description: s.description,
      keywords: [],
    }))
  } catch {
    return staticServices
  }
}

// Service titles for the enquiry form dropdown.
export async function getServiceOptions() {
  const list = await getPublicServices()
  return list.map((s) => s.name)
}

// Submit a public enquiry. Returns { ok, mode } where mode is 'supabase' or
// 'local' (demo fallback). Throws only on validation/network failure in
// supabase mode; in demo mode it always resolves after local save.
export async function submitEnquiry({ name, phone, service, message }) {
  const payload = {
    name: name.trim(),
    phone: phone.trim(),
    service,
    message: (message || '').trim(),
  }

  if (!isSupabaseConfigured) {
    // Demo mode: keep a local copy only. No claim of a server connection.
    try {
      const raw = localStorage.getItem('sds_enquiries')
      const prev = raw ? JSON.parse(raw) : []
      const next = [{ ...payload, id: `local-${Date.now()}`, createdAt: new Date().toISOString() }, ...prev]
      localStorage.setItem('sds_enquiries', JSON.stringify(next))
    } catch {
      /* ignore storage errors */
    }
    return { ok: true, mode: 'local' }
  }

  const { error } = await supabase.from('enquiries').insert(payload)
  if (error) throw error
  return { ok: true, mode: 'supabase' }
}

// ---------------------------------------------------------------------------
// ADMIN queries (assume caller is an authenticated admin; RLS enforces it)
// ---------------------------------------------------------------------------

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'In Progress', 'Completed', 'Rejected']

function normalizeEnquiryRow(row) {
  if (!row) return null
  return {
    ...row,
    name: row.full_name ?? row.name ?? '',
    phone: row.mobile_number ?? row.phone ?? '',
    service: row.service_name ?? row.service ?? '',
    message: row.customer_message ?? row.message ?? '',
  }
}

export async function fetchEnquiries({ search = '', service = '', status = '', sort = 'desc' } = {}) {
  if (!isSupabaseConfigured) return []
  let query = supabase.from('customer_enquiries').select('*')
  if (search.trim()) {
    const t = `%${search.trim()}%`
    query = query.or(`full_name.ilike.${t},mobile_number.ilike.${t}`)
  }
  if (service) query = query.eq('service_name', service)
  if (status) query = query.eq('status', status)
  query = query.order('created_at', { ascending: sort === 'asc' })
  const { data, error } = await query
  if (error) throw error
  return (data || []).map(normalizeEnquiryRow)
}

export async function updateEnquiryStatus(id, status) {
  const { error } = await supabase.from('customer_enquiries').update({ status }).eq('id', id)
  if (error) throw error
}

export async function updateEnquiryPriority(id, priority) {
  const { error } = await supabase.from('customer_enquiries').update({ priority }).eq('id', id)
  if (error) throw error
}

export async function updateEnquiryNotes(id, internal_notes) {
  const { error } = await supabase.from('customer_enquiries').update({ internal_notes }).eq('id', id)
  if (error) throw error
}

export async function deleteEnquiry(id) {
  const { error } = await supabase.from('customer_enquiries').delete().eq('id', id)
  if (error) throw error
}

export async function fetchServicesAdmin() {
  if (!isSupabaseConfigured) return []
  const { data, error } = await supabase.from('services').select('*').order('category').order('title')
  if (error) throw error
  return data || []
}

export async function upsertService(service) {
  const fields = {
    title: service.title,
    category: service.category,
    description: service.description,
    is_active: Boolean(service.is_active),
  }

  if (service.id) {
    const { data, error } = await supabase
      .from('services')
      .update(fields)
      .eq('id', service.id)
      .select()
      .single()
    if (error) throw error
    if (!data) throw new Error('Service record was not updated. Check administrator permissions.')
    return data
  }

  const { data, error } = await supabase
    .from('services')
    .insert(fields)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function setServiceActive(id, isActive) {
  const { error } = await supabase.from('services').update({ is_active: isActive }).eq('id', id)
  if (error) throw error
}

export async function fetchCustomers({ search = '' } = {}) {
  if (!isSupabaseConfigured) return []
  let query = supabase.from('customers').select('*').order('created_at', { ascending: false })
  if (search.trim()) {
    const t = `%${search.trim()}%`
    query = query.or(`name.ilike.${t},phone.ilike.${t}`)
  }
  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function fetchCustomerEnquiries(customerId) {
  if (!isSupabaseConfigured || !customerId) return []
  const { data, error } = await supabase
    .from('enquiries')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function updateCustomerNotes(id, notes) {
  const { error } = await supabase.from('customers').update({ notes }).eq('id', id)
  if (error) throw error
}
