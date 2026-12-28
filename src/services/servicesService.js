import { categories as baseCategories, services as baseServices } from '../data/services.js'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js'
import { readDemo, writeDemo } from './storage.js'

const KEY = 'sds_demo_services'

function enrich(s) {
  return {
    ...s,
    title: s.title || s.name,
    name: s.title || s.name,
    required_documents:
      s.required_documents || 'Please verify exact document checklist via WhatsApp before submission.',
    eligibility: s.eligibility || 'Eligibility varies — please confirm against official guidelines.',
    processing_time: s.processing_time || 'Depends on official portal / department timeline.',
    fee: s.fee || 'Contact for pricing',
    is_active: s.is_active !== undefined ? s.is_active : true,
  }
}

function load() {
  const existing = readDemo(KEY, null)
  if (!existing) {
    const seeded = baseServices.map(enrich)
    writeDemo(KEY, seeded)
    return seeded
  }
  return existing.map(enrich)
}

export const serviceCategories = baseCategories

// Reads from Supabase public.services when configured so admin edits appear
// immediately on the public website, enquiry form, and chatbot.
export async function listServices({ includeInactive = false } = {}) {
  if (isSupabaseConfigured && supabase) {
    let query = supabase
      .from('services')
      .select('id, title, category, description, is_active, created_at, updated_at')
      .order('category')
      .order('title')
    if (!includeInactive) {
      query = query.eq('is_active', true)
    }
    const { data, error } = await query
    if (error) {
      // eslint-disable-next-line no-console
      console.error('[servicesService] Supabase fetch failed:', error)
      throw error
    }
    return (data || []).map(enrich)
  }

  const list = load()
  return includeInactive ? list : list.filter((s) => s.is_active)
}

export async function saveService(svc) {
  const list = load()
  const clean = enrich({
    ...svc,
    id: svc.id || `demo-svc-${Date.now()}`,
    name: svc.title || svc.name,
    title: svc.title || svc.name,
    keywords: svc.keywords || [],
  })
  const exists = list.some((s) => s.id === clean.id)
  const next = exists ? list.map((s) => (s.id === clean.id ? clean : s)) : [clean, ...list]
  writeDemo(KEY, next)
  return clean
}

export async function toggleServiceActive(id, isActive) {
  const list = load()
  const next = list.map((s) => (s.id === id ? { ...s, is_active: isActive } : s))
  writeDemo(KEY, next)
  return next.find((s) => s.id === id) || null
}
