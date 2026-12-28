import { useEffect, useState } from 'react'
import { Send, MessageCircle, AlertTriangle, Info, CheckCircle2 } from 'lucide-react'
import { createEnquiry } from '../services/enquiriesService.js'
import { upsertCustomerFromEnquiry } from '../services/customersService.js'
import { listServices } from '../services/servicesService.js'
import { enquiryWhatsApp } from '../lib/whatsapp.js'

export default function EnquiryForm() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    service: '',
    message: '',
    consent: false,
  })
  const [serviceOptions, setServiceOptions] = useState([])
  const [error, setError] = useState('')
  const [submittedLink, setSubmittedLink] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    listServices({ includeInactive: false }).then((rows) => {
      setServiceOptions(rows.map((s) => s.title))
    })

    const onSelect = (e) => {
      if (e.detail) {
        setForm((f) => ({ ...f, service: e.detail }))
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
    if (!form.name.trim()) {
      setError('Please enter your name.')
      return
    }
    if (!/^[0-9+\s-]{8,15}$/.test(form.phone.trim())) {
      setError('Please enter a valid mobile number.')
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

    const waLink = enquiryWhatsApp({
      name: form.name.trim(),
      phone: form.phone.trim(),
      service: form.service,
      message: form.message,
    })

    try {
      await createEnquiry(form)
      await upsertCustomerFromEnquiry({ name: form.name, phone: form.phone })
      setSubmittedLink(waLink)
      window.open(waLink, '_blank', 'noopener,noreferrer')
      setForm({ name: '', phone: '', service: '', message: '', consent: false })
    } catch {
      setError('Could not save your demo enquiry. Please try again or use WhatsApp directly.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="section section-alt" id="enquiry">
      <div className="container narrow">
        <div className="section-head">
          <h2>Start an enquiry</h2>
          <p>Tell us what you need and we’ll prepare your WhatsApp message right away.</p>
        </div>

        <p className="form-info">
          <Info size={15} />
          <strong>DEMO MODE:</strong> Enquiries are saved only in this browser
          (<code>localStorage</code>) and are NOT sent to a server or permanently synchronized.
        </p>

        <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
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
              <label htmlFor="phone">Mobile number *</label>
              <input
                id="phone"
                type="tel"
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
            <label htmlFor="message">Message (optional)</label>
            <textarea
              id="message"
              rows={4}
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
              <Send size={16} /> {submitting ? 'Preparing…' : 'Submit & open WhatsApp'}
            </button>
            <span className="form-note">
              <MessageCircle size={15} /> Opens WhatsApp (+91 74112 99974) with prefilled details.
            </span>
          </div>

          {submittedLink && (
            <div className="form-success" role="status">
              <CheckCircle2 size={16} />
              <div>
                <strong>Enquiry recorded in local demo mode.</strong>{' '}
                If WhatsApp did not open automatically,{' '}
                <a href={submittedLink} target="_blank" rel="noopener noreferrer">
                  click here to send on WhatsApp
                </a>.
              </div>
            </div>
          )}

          <p className="form-warning">
            <AlertTriangle size={15} />
            Do not enter Aadhaar numbers, OTPs, passwords, or identity documents.
          </p>
        </form>
      </div>
    </section>
  )
}
