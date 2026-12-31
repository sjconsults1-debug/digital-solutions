import { useState } from 'react'
import { Search, MessageCircle, Clock, CheckCircle2, AlertCircle, FileCheck2 } from 'lucide-react'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { lookupServiceOrder } from '../lib/ordersService.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import { SITE } from '../config.js'

export default function TrackOrderPage() {
  const [reference, setReference] = useState('')
  const [accessCode, setAccessCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleLookup(e) {
    e.preventDefault()
    const ref = reference.trim().toUpperCase()
    const code = accessCode.trim().toUpperCase()
    if (!ref || !code) {
      setError('Please enter both your order reference and verification code.')
      return
    }
    if (!isSupabaseConfigured) {
      setError('Order tracking is not enabled yet. Please contact us on WhatsApp for status updates.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    try {
      const data = await lookupServiceOrder(ref, code)
      if (!data) {
        setError('No order matched that reference and verification code. Please check both values or contact us on WhatsApp.')
      } else {
        setResult(data)
      }
    } catch {
      setError('Unable to check order status right now. Please contact us on WhatsApp.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">Order Tracking</span>
          <h1>Track your service order</h1>
          <p>
            Enter the order reference and the verification code shared with you by our team.
            This page shows only your order status and public updates — never other customers’ details.
          </p>
        </div>

        <div className="page-card">
          <form onSubmit={handleLookup} className="admin-login-form" noValidate>
            <div className="field">
              <label htmlFor="order-reference">Order reference *</label>
              <input
                id="order-reference"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="SDS-ORD-XXXX-XXXX-XXXX"
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label htmlFor="order-access-code">Verification code *</label>
              <input
                id="order-access-code"
                type="text"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                placeholder="10-character code from our team"
                autoComplete="off"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={16} /> {loading ? 'Checking…' : 'Check order status'}
            </button>
          </form>

          {error && (
            <p className="form-error" role="alert" style={{ marginTop: '1rem' }}>
              <AlertCircle size={15} /> {error}
            </p>
          )}

          {result && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="wa-preview-box" style={{ marginTop: 0 }}>
                <div className="wa-preview-head">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>{result.service_name}</strong>
                    <span>
                      Order <span className="order-ref">{result.order_reference}</span> · Status:{' '}
                      <strong>{result.status}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {Array.isArray(result.pending_documents) && result.pending_documents.length > 0 && (
                <div className="doc-pending-box">
                  <strong>Documents pending</strong>
                  <ul className="doc-pending-list">
                    {result.pending_documents.map((doc, idx) => (
                      <li key={idx}>
                        {doc.document_name}
                        {doc.is_mandatory === false ? ' (optional)' : ' (mandatory)'}
                      </li>
                    ))}
                  </ul>
                  <span className="cell-sub">
                    Please share these documents as instructed by our team. Receipt by
                    our team does not by itself confirm department verification.
                  </span>
                </div>
              )}

              {result.pending_requirements && (
                <div className="form-warning" style={{ marginTop: '1rem' }}>
                  <FileCheck2 size={17} />
                  <div>
                    <strong>Pending requirements</strong>
                    <p style={{ margin: '4px 0 0' }}>{result.pending_requirements}</p>
                  </div>
                </div>
              )}

              <h3 style={{ marginTop: '1.25rem' }}>Status timeline</h3>
              {Array.isArray(result.history) && result.history.length > 0 ? (
                <ul className="history-list">
                  {result.history.map((item, idx) => (
                    <li key={idx} style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 8 }}>
                        <strong>{item.status}</strong>
                        <span className="cell-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} /> {new Date(item.created_at).toLocaleString()}
                        </span>
                      </div>
                      {item.public_message && <span className="cell-sub">{item.public_message}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="cell-sub">No status updates posted yet.</p>
              )}
            </div>
          )}

          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <a
              className="btn btn-ghost"
              href={whatsAppUrl(`Hello ${SITE.name}, I need help with my order${result ? ` (${result.order_reference})` : ''}.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> Need help? Contact us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
