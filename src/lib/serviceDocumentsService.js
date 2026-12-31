import { supabase, isSupabaseConfigured } from './supabaseClient.js'
import { readDemo, writeDemo } from '../services/storage.js'

// ---------------------------------------------------------------------------
// Phase 9: Service-wise Required Documents
//
// IMPORTANT (accuracy): this module never invents official requirements.
// Checklists are empty until an administrator adds entries they have verified
// against official sources. The public UI labels every checklist indicative.
// ---------------------------------------------------------------------------

export const ALL_INDIA = 'All India'

export const APPLICANT_CATEGORIES = [
  { value: 'all', label: 'All applicants' },
  { value: 'adult', label: 'Adult' },
  { value: 'minor', label: 'Minor' },
]

export const INDIAN_STATES_AND_UTS = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
  'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi (NCT)',
  'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
]

export const DOCUMENT_DISCLAIMER =
  'This checklist is indicative only, to help you prepare. Requirements may vary by department, state and applicant type, and departments may ask for additional documents. Please confirm the current requirements on the official portal or with us before applying or submitting. We do not guarantee application approval. Government/portal fees (if any) are separate from our assistance charges.'

const DEMO_DOCS_KEY = 'sds_demo_service_documents'
const DEMO_ORDER_DOCS_KEY = 'sds_demo_order_documents'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function normalizeServiceName(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
}

export function slugifyServiceName(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

function serviceTitleOf(service) {
  if (!service) return ''
  if (typeof service === 'string') return service
  return service.title || service.name || service.service_name || ''
}

// Build the link fields stored on every requirement row. Orders and enquiries
// in this app reference services by name (there is no service FK on them), so
// service_name is always stored; service_id/service_slug add structured links
// for Supabase (uuid) and static/demo (slug) catalogues respectively.
export function serviceLinkFields(service) {
  const title = serviceTitleOf(service).trim()
  const id = service && typeof service === 'object' ? service.id || service.service_id || '' : ''
  return {
    service_id: UUID_RE.test(id) ? id : null,
    service_slug: slugifyServiceName(title) || (!UUID_RE.test(id) && id ? String(id) : null),
    service_name: title,
  }
}

export function sortDocuments(docs) {
  return [...(docs || [])].sort((a, b) => {
    const orderA = Number(a.display_order ?? 0)
    const orderB = Number(b.display_order ?? 0)
    if (orderA !== orderB) return orderA - orderB
    return new Date(a.created_at || 0) - new Date(b.created_at || 0)
  })
}

// Requirements relevant to one service, matched by structured link when
// available and by (normalised) service name otherwise — the existing
// architecture identifies services all three ways depending on mode.
export function documentsForService(docs, service) {
  const title = serviceTitleOf(service)
  const id = service && typeof service === 'object' ? service.id || service.service_id || '' : ''
  const slug = slugifyServiceName(title)
  return sortDocuments(
    (docs || []).filter((doc) => {
      if (id && doc.service_id && doc.service_id === id) return true
      if (doc.service_slug && (doc.service_slug === id || (slug && doc.service_slug === slug))) return true
      return title && normalizeServiceName(doc.service_name) === normalizeServiceName(title)
    }),
  )
}

// Filter by the viewer's state and applicant category.
// - state "All India" (the default view) shows only pan-India rows; picking a
//   state additionally shows rows specific to that state.
// - applicant "all" shows every row (labelled); picking Adult/Minor shows
//   rows for that category plus rows that apply to all applicants.
export function filterDocuments(docs, { state = ALL_INDIA, applicantCategory = 'all' } = {}) {
  const wantedState = normalizeServiceName(state || ALL_INDIA)
  const wantedCategory = applicantCategory || 'all'
  return sortDocuments(
    (docs || []).filter((doc) => {
      const docState = normalizeServiceName(doc.applicable_state || ALL_INDIA)
      const stateMatches = !docState || docState === 'all india' || docState === wantedState
      if (!stateMatches) return false
      const docCategory = doc.applicant_category || 'all'
      return wantedCategory === 'all' || docCategory === 'all' || docCategory === wantedCategory
    }),
  )
}

export function splitMandatoryOptional(docs) {
  const sorted = sortDocuments(docs)
  return {
    mandatory: sorted.filter((d) => d.is_mandatory !== false),
    optional: sorted.filter((d) => d.is_mandatory === false),
  }
}

export function validateDocumentInput(input) {
  const doc = input || {}
  if (!String(doc.document_name || '').trim()) return 'Document name is required.'
  if (String(doc.document_name).trim().length > 120) return 'Document name must be 120 characters or less.'
  if (String(doc.description || '').length > 1000) return 'Description/instructions must be 1000 characters or less.'
  const order = Number(doc.display_order ?? 0)
  if (!Number.isInteger(order) || order < 0 || order > 9999) {
    return 'Display order must be a whole number between 0 and 9999.'
  }
  if (!String(doc.applicable_state || ALL_INDIA).trim()) return 'Applicable state is required.'
  if (String(doc.applicable_state).trim().length > 60) return 'Applicable state must be 60 characters or less.'
  if (!APPLICANT_CATEGORIES.some((c) => c.value === doc.applicant_category)) {
    return 'Applicant category must be All applicants, Adult or Minor.'
  }
  if (doc.last_reviewed_on) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(doc.last_reviewed_on) || Number.isNaN(Date.parse(doc.last_reviewed_on))) {
      return 'Last-reviewed date must be a valid date.'
    }
    const today = new Date().toISOString().slice(0, 10)
    if (doc.last_reviewed_on > today) return 'Last-reviewed date cannot be in the future.'
  }
  return ''
}

function cleanPayload(input, service) {
  const link = service ? serviceLinkFields(service) : {
    service_id: input.service_id || null,
    service_slug: input.service_slug || null,
    service_name: String(input.service_name || '').trim(),
  }
  return {
    ...link,
    document_name: String(input.document_name || '').trim(),
    description: String(input.description || '').trim() || null,
    is_mandatory: input.is_mandatory !== false,
    display_order: Number(input.display_order ?? 0),
    is_active: input.is_active !== false,
    applicable_state: String(input.applicable_state || ALL_INDIA).trim(),
    applicant_category: input.applicant_category || 'all',
    last_reviewed_on: input.last_reviewed_on || null,
  }
}

// ---------------------------------------------------------------------------
// Demo (localStorage) mode — used only when Supabase is not configured.
// Mirrors the existing src/services/* demo pattern; data never leaves the
// browser and is not secure customer storage.
// ---------------------------------------------------------------------------

function demoDocuments() {
  return readDemo(DEMO_DOCS_KEY, [])
}

function demoOrderDocuments() {
  return readDemo(DEMO_ORDER_DOCS_KEY, [])
}

function demoId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

// ---------------------------------------------------------------------------
// Requirement CRUD (admin writes are enforced by RLS: is_admin() only)
// ---------------------------------------------------------------------------

export async function fetchServiceDocuments({ includeInactive = false } = {}) {
  if (!isSupabaseConfigured) {
    const all = demoDocuments()
    return sortDocuments(includeInactive ? all : all.filter((d) => d.is_active !== false))
  }
  let query = supabase
    .from('service_document_requirements')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (!includeInactive) query = query.eq('is_active', true)
  const { data, error } = await query
  if (error) throw error
  return sortDocuments(data || [])
}

// Public-safe variant: never breaks the public pages if the Phase 9 tables
// have not been created yet (proposed SQL not applied). Returns [] instead.
export async function fetchPublicServiceDocuments() {
  try {
    return await fetchServiceDocuments({ includeInactive: false })
  } catch {
    return []
  }
}

export async function createServiceDocument(input, service) {
  const problem = validateDocumentInput(input)
  if (problem) throw new Error(problem)
  const payload = cleanPayload(input, service)
  if (!payload.service_name) throw new Error('Please select a service first.')
  if (!isSupabaseConfigured) {
    const row = { ...payload, id: demoId('demo-doc'), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    writeDemo(DEMO_DOCS_KEY, [row, ...demoDocuments()])
    return row
  }
  const { data, error } = await supabase
    .from('service_document_requirements')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateServiceDocument(id, input, service) {
  const problem = validateDocumentInput(input)
  if (problem) throw new Error(problem)
  const payload = cleanPayload(input, service)
  if (!isSupabaseConfigured) {
    const next = demoDocuments().map((d) =>
      d.id === id ? { ...d, ...payload, updated_at: new Date().toISOString() } : d,
    )
    writeDemo(DEMO_DOCS_KEY, next)
    return next.find((d) => d.id === id) || null
  }
  const { data, error } = await supabase
    .from('service_document_requirements')
    .update(payload)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteServiceDocument(id) {
  if (!isSupabaseConfigured) {
    writeDemo(DEMO_DOCS_KEY, demoDocuments().filter((d) => d.id !== id))
    return
  }
  const { error } = await supabase.from('service_document_requirements').delete().eq('id', id)
  if (error) throw error
}

export async function setServiceDocumentActive(id, isActive) {
  if (!isSupabaseConfigured) {
    writeDemo(
      DEMO_DOCS_KEY,
      demoDocuments().map((d) => (d.id === id ? { ...d, is_active: isActive } : d)),
    )
    return
  }
  const { error } = await supabase
    .from('service_document_requirements')
    .update({ is_active: Boolean(isActive) })
    .eq('id', id)
  if (error) throw error
}

// Persist a new order: ids are stored as display_order 10, 20, 30, … so an
// admin can later insert items between them via the display-order field.
export async function reorderServiceDocuments(orderedIds) {
  if (!isSupabaseConfigured) {
    const byId = new Map(demoDocuments().map((d) => [d.id, d]))
    orderedIds.forEach((id, i) => {
      if (byId.has(id)) byId.set(id, { ...byId.get(id), display_order: (i + 1) * 10 })
    })
    writeDemo(DEMO_DOCS_KEY, [...byId.values()])
    return
  }
  for (let i = 0; i < orderedIds.length; i += 1) {
    const { error } = await supabase
      .from('service_document_requirements')
      .update({ display_order: (i + 1) * 10 })
      .eq('id', orderedIds[i])
    if (error) throw error
  }
}

// ---------------------------------------------------------------------------
// Per-order receipt tracking (staff-recorded receipt ONLY — this is separate
// from official department verification and is labelled as such in the UI).
// ---------------------------------------------------------------------------

export async function fetchOrderDocuments(orderId) {
  if (!orderId) return []
  if (!isSupabaseConfigured) {
    return sortDocuments(demoOrderDocuments().filter((d) => d.order_id === orderId))
  }
  const { data, error } = await supabase
    .from('service_order_documents')
    .select('*')
    .eq('order_id', orderId)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function setOrderDocumentReceipt(orderId, requirement, received) {
  const payload = {
    order_id: orderId,
    requirement_id: UUID_RE.test(requirement.id || '') ? requirement.id : null,
    requirement_name: String(requirement.document_name || requirement.requirement_name || '').trim(),
    is_mandatory: requirement.is_mandatory !== false,
    display_order: Number(requirement.display_order ?? 0),
    receipt_status: received ? 'received' : 'pending',
    // received_at is set/cleared here; received_by is filled below (Supabase).
    received_at: received ? new Date().toISOString() : null,
  }
  if (!payload.requirement_name) throw new Error('Document name is missing.')

  if (!isSupabaseConfigured) {
    const all = demoOrderDocuments()
    const idx = all.findIndex(
      (d) => d.order_id === orderId && d.requirement_id === requirement.id,
    )
    const row = { ...payload, requirement_id: requirement.id, id: idx >= 0 ? all[idx].id : demoId('demo-order-doc') }
    const next = idx >= 0 ? all.map((d, i) => (i === idx ? row : d)) : [...all, row]
    writeDemo(DEMO_ORDER_DOCS_KEY, next)
    return row
  }

  let receivedBy = null
  if (received) {
    try {
      const { data } = await supabase.auth.getUser()
      receivedBy = data?.user?.id || null
    } catch {
      receivedBy = null
    }
  }
  const { data, error } = await supabase
    .from('service_order_documents')
    .upsert(
      { ...payload, received_by: received ? receivedBy : null },
      { onConflict: 'order_id,requirement_id' },
    )
    .select()
    .single()
  if (error) throw error
  return data
}
