import { faqs as baseFaqs } from '../data/faqs.js'
import { readDemo, writeDemo } from './storage.js'

const KEY = 'sds_demo_faqs'

function load() {
  const existing = readDemo(KEY, null)
  if (!existing) {
    const seeded = baseFaqs.map((f, idx) => ({
      id: `demo-faq-${idx + 1}`,
      ...f,
      is_active: true,
    }))
    writeDemo(KEY, seeded)
    return seeded
  }
  return existing
}

// Future Supabase table: public.faqs
export async function listFaqs({ includeInactive = false } = {}) {
  const list = load()
  return includeInactive ? list : list.filter((f) => f.is_active !== false)
}

export async function saveFaq(faq) {
  const list = load()
  const clean = {
    id: faq.id || `demo-faq-${Date.now()}`,
    question: faq.question.trim(),
    answer: faq.answer.trim(),
    keywords: Array.isArray(faq.keywords)
      ? faq.keywords
      : String(faq.keywords || '')
          .split(',')
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean),
    is_active: faq.is_active !== undefined ? faq.is_active : true,
  }
  const exists = list.some((f) => f.id === clean.id)
  const next = exists ? list.map((f) => (f.id === clean.id ? clean : f)) : [clean, ...list]
  writeDemo(KEY, next)
  return clean
}

export async function deleteFaq(id) {
  const next = load().filter((f) => f.id !== id)
  writeDemo(KEY, next)
}
