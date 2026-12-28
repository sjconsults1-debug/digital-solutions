import { useEffect, useState } from 'react'
import {
  Send,
  MessageCircle,
  AlertTriangle,
  Info,
  CheckCircle2,
  Copy,
  Check,
  Phone,
  MapPin,
} from 'lucide-react'
import { createEnquiry } from '../services/enquiriesService.js'
import { upsertCustomerFromEnquiry } from '../services/customersService.js'
import { listServices } from '../services/servicesService.js'
import { enquiryWhatsApp, whatsAppUrl } from '../lib/whatsapp.js'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js'
import { trackEvent } from '../lib/analytics.js'
import { SITE } from '../config.js'

// Validate Indian 10-digit mobile numbers (optional +91 or leading 0).
export function normalizeIndianMobile(raw) {
  let digits = String(raw || '').replace(/[\s\-()]/g, '')
  if (digits.startsWith('+91')) digits = digits.slice(3)
  else if (digits.startsWith('91') && digits.length === 12) digits = digits.slice(2)
  else if (digits.startsWith('0') && digits.length === 11) digits = digits.slice(1)
  return /^[6-9]\d{9}$/.test(digits) ? digits : null
}

function formatMessageText({ name, phone, service, message }) {
  const lines = [
    `Hello ${SITE.name}, I'd like help with a service.`,
    '',
    `Name: ${name}`,
    `Mobile: +91 ${phone}`,
    `Service: ${service}`,
  ]
  if (message && message.trim()) {
    lines.push('', `Details: ${message.trim()}`)
  }
  return lines.join('\n')
}

export default function EnquiryForm() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    service: '',
    message: '',
    consent: false,
    website: '', // honeypot field for basic anti-spam
  })
  const [serviceOptions, setServiceOptions] = useState([])
  const [error, setError] = useState('')
  const [prepared, setPrepared] = useState(null) // { waLink, previewText, name, service }
  const [copied, setCopied] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    listServices({ includeInactive: false }).then((rows) => {
      setServiceOptions(rows.map((s) => s.title))
    })

    const onSelect = (e) => {
      if (e.detail) {
        setForm((f) => ({ ...f, service: e.detail }))
        setPrepared(null)
      }
    }
    window.addEventListener('sds:select-service', onSelect)
    return () => window.removeEventListener('sds:select-service', onSelect)
  }, [])

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    // Honeypot check: bots often fill hidden fields. Frontend-only anti-spam
    // is NOT sufficient security; add Cloudflare Turnstile + server checks later.
    if (form.website.trim() !== '') {
      return
    }
    if (!form.name.trim()) {
      setError('Please enter your name.')
      return
    }
    const mobile = normalizeIndianMobile(form.phone)
    if (!mobile) {
      setError('Please enter a valid 10-digit Indian mobile number (starting with 6–9).')
      return
    }
    if (!form.service) {
      setError('Please select the service you need.')
      return
    }
    if (!form.consent) {
      setError('Please tick the consent box to proceed.')
      return
    }

    setError('')
    setSubmitting(true)

    const previewText = formatMessageText({
      name: form.name.trim(),
      phone: mobile,
      service: form.service,
      message: form.message,
    })
    const waLink = enquiryWhatsApp({
      name: form.name.trim(),
      phone: `+91 ${mobile}`,
      service: form.service,
      message: form.message,
    })

    try {
      if (isSupabaseConfigured && supabase) {
        // Production path: submit directly to public.customer_enquiries in Supabase.
        // Do NOT silently fall back to localStorage if the database insert fails.
        const { error: dbError } = await supabase.from('customer_enquiries').insert({
          full_name: form.name.trim(),
          mobile_number: mobile,
          service_name: form.service,
          customer_message: (form.message || '').trim() || null,
          status: 'New',
          priority: 'Normal',
          source: 'Website',
        })
        if (dbError) throw dbError
      } else if (import.meta.env.DEV) {
        // Local dev demo path only — never writes test customer data in production.
        await createEnquiry({ ...form, phone: mobile })
        await upsertCustomerFromEnquiry({ name: form.name, phone: mobile })
      }
      setPrepared({
        waLink,
        previewText,
        name: form.name.trim(),
        service: form.service,
        savedToDb: isSupabaseConfigured,
      })
      trackEvent('enquiry_submitted', {
        service_name: form.service,
        saved_to_db: isSupabaseConfigured,
      })
      setCopied(false)
      setForm({ name: '', phone: '', service: '', message: '', consent: false, website: '' })
    } catch (err) {
      setError(
        isSupabaseConfigured
          ? `Could not submit your enquiry to our server (${err?.message || 'network error'}). Please try again or contact us directly on WhatsApp.`
          : 'Could not prepare your enquiry. Please try again or contact us on WhatsApp.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCopy() {
    if (!prepared) return
    try {
      await navigator.clipboard.writeText(prepared.previewText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard may be blocked in some browsers */
    }
  }

  return (
    <section className="section section-alt" id="enquiry">
      <div className="container narrow">
        <div className="section-head">
          <h2>Start an enquiry</h2>
          <p>Share your basic details and review your WhatsApp message before sending.</p>
        </div>

        <div className="form-info">
          <Info size={16} />
          <div className="form-info-body">
            {isSupabaseConfigured ? (
              <>
                <p className="form-info-text">
                  Submit your enquiry below and optionally continue the conversation on WhatsApp.
                </p>
                <a
                  className="form-info-phone"
                  href={whatsAppUrl(`Hello ${SITE.name}, I would like help with a service.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {SITE.phoneDisplay}
                </a>
              </>
            ) : (
              <p className="form-info-text">
                <strong>How it works:</strong> WhatsApp is our primary enquiry channel. Fill in the
                details below to prepare your message, then press <strong>Send</strong> inside WhatsApp.
                {import.meta.env.DEV && ' (In local dev mode, a temporary demo copy is also stored in browser localStorage.)'}
              </p>
            )}
          </div>
        </div>

        <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
          {/* Hidden honeypot field (anti-spam preparation — not sufficient alone). */}
          <div style={{ display: 'none' }} aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => update('website', e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="name">Customer name *</label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="e.g. Ravi Kumar"
            />
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="phone">Indian mobile number *</label>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="e.g. 98765 43210"
              />
            </div>
            <div className="field">
              <label htmlFor="service">Service required *</label>
              <select
                id="service"
                value={form.service}
                onChange={(e) => update('service', e.target.value)}
              >
                <option value="">Select a service…</option>
                {serviceOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="message">Short message (optional)</label>
            <textarea
              id="message"
              rows={3}
              value={form.message}
              onChange={(e) => update('message', e.target.value)}
              placeholder="Briefly describe what you need help with."
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.consent}
              onChange={(e) => update('consent', e.target.checked)}
            />
            <span>
              I agree to be contacted regarding this enquiry and confirm I am not submitting
              Aadhaar numbers, OTPs, or passwords.
            </span>
          </label>

          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={16} /> {submitting ? 'Preparing…' : 'Prepare WhatsApp enquiry'}
            </button>
            <span className="form-note">
              <MessageCircle size={15} /> You will review the message before sending.
            </span>
          </div>

          {prepared && (
            <div className="wa-preview-box" role="status">
              <div className="wa-preview-head">
                <CheckCircle2 size={18} />
                <div>
                  <strong>
                    {prepared.savedToDb
                      ? 'Thank you! Your enquiry has been submitted.'
                      : 'Your WhatsApp message is ready.'}
                  </strong>
                  <span>
                    {prepared.savedToDb
                      ? 'For faster response, you can also open WhatsApp below and press Send.'
                      : (
                        <>
                          It has <strong>not</strong> been sent yet — tap the button below and press{' '}
                          <strong>Send</strong> in WhatsApp to reach us.
                        </>
                      )}
                  </span>
                </div>
              </div>
              <pre className="wa-preview-text">{prepared.previewText}</pre>
              <div className="wa-preview-actions">
                <a
                  className="btn btn-primary btn-sm"
                  href={prepared.waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={15} /> Open WhatsApp ({SITE.phoneDisplay})
                </a>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopy}>
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                  {copied ? 'Copied' : 'Copy message'}
                </button>
              </div>
            </div>
          )}

          <div className="trust-note">
            <p>
              <strong>Transparency:</strong> Government fees and service charges may be separate.
              We do not guarantee approvals or processing times. Some services may require a
              physical visit or original documents for verification.
            </p>
            <div className="trust-contact">
              <div className="trust-contact-row trust-phone">
                <Phone size={15} className="trust-icon" />
                <a href="tel:+917411299974">{SITE.phoneDisplay}</a>
              </div>
              <div className="trust-contact-row trust-location">
                <MapPin size={15} className="trust-icon" />
                <span>{SITE.location}</span>
              </div>
            </div>
          </div>

          <p className="form-warning">
            <AlertTriangle size={15} />
            Do not enter Aadhaar numbers, OTPs, passwords, or identity documents.
          </p>
        </form>
      </div>
    </section>
  )
}
