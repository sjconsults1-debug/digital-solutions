import { useState } from 'react'
import { Search, MessageCircle, Clock, CheckCircle2, AlertCircle } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import { SITE } from '../config.js'

export default function TrackPage() {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleLookup(e) {
    e.preventDefault()
    const trimmed = code.trim().toUpperCase()
    if (!trimmed) {
      setError('Please enter your tracking ID.')
      return
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Application tracking is not enabled yet. Please contact us on WhatsApp for status updates.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    try {
      // Calls a SECURITY DEFINER RPC that returns ONLY non-sensitive tracking
      // fields (never phone, email, database UUID, or internal admin notes).
      const { data, error: rpcError } = await supabase.rpc('get_application_tracking', {
        p_tracking_code: trimmed,
      })
      if (rpcError) throw rpcError
      if (!data) {
        setError('No service request matched that tracking ID. Please double-check the code or contact us on WhatsApp.')
      } else {
        setResult(data)
      }
    } catch {
      setError('Unable to check tracking status right now. Please contact us on WhatsApp.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">Application Tracking</span>
          <h1>Track your request</h1>
          <p>
            Enter your Smart Digital Solutions tracking ID to view progress managed by our team.
            This does not automatically check government portals.
          </p>
        </div>

        <div className="page-card">
          <form onSubmit={handleLookup} className="admin-login-form" noValidate>
            <div className="field">
              <label htmlFor="tracking-code">Tracking ID</label>
              <input
                id="tracking-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. SDS-XXXX-XXXX-XXXX"
                autoComplete="off"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={16} /> {loading ? 'Checking…' : 'Check status'}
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
                      Status: <strong>{result.current_status}</strong> · Received{' '}
                      {new Date(result.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <h3 style={{ marginTop: '1.25rem' }}>Progress timeline</h3>
              {Array.isArray(result.timeline) && result.timeline.length > 0 ? (
                <ul className="history-list">
                  {result.timeline.map((item, idx) => (
                    <li key={idx} style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 8 }}>
                        <strong>{item.status}</strong>
                        <span className="cell-sub" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} /> {new Date(item.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {item.public_message && <span className="cell-sub">{item.public_message}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="cell-sub">No timeline updates posted yet.</p>
              )}
            </div>
          )}

          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <a
              className="btn btn-ghost"
              href={whatsAppUrl(`Hello ${SITE.name}, I would like a status update on my request${code ? ` (${code.trim().toUpperCase()})` : ''}.`)}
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
