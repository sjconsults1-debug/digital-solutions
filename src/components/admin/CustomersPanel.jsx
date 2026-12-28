import { useEffect, useState } from 'react'
import { Search, MessageCircle, X, RefreshCw } from 'lucide-react'
import { fetchCustomers, fetchCustomerEnquiries, updateCustomerNotes } from '../../lib/api.js'
import { customerWhatsApp } from '../../lib/whatsapp.js'

export default function CustomersPanel() {
  const [customers, setCustomers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [history, setHistory] = useState([])
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)

  async function load(q = search) {
    setLoading(true)
    setError('')
    try {
      const data = await fetchCustomers({ search: q })
      setCustomers(data)
    } catch (err) {
      setError(err?.message || 'Could not load customers.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function openCustomer(c) {
    setSelected(c)
    setNotes(c.notes || '')
    setHistory([])
    try {
      const rows = await fetchCustomerEnquiries(c.id)
      setHistory(rows)
    } catch {
      setHistory([])
    }
  }

  async function handleSaveNotes() {
    if (!selected) return
    setSavingNotes(true)
    setError('')
    try {
      await updateCustomerNotes(selected.id, notes)
      setSelected((prev) => (prev ? { ...prev, notes } : prev))
      await load(search)
    } catch (err) {
      setError(err?.message || 'Could not save customer notes.')
    } finally {
      setSavingNotes(false)
    }
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Customer management</h2>
          <p>View customers, enquiry history and non-sensitive follow-up notes.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => load(search)}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="admin-filters">
        <div className="admin-search" style={{ flex: 1 }}>
          <Search size={16} className="search-icon" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              load(e.target.value)
            }}
            placeholder="Search customer name or phone…"
            aria-label="Search customers"
          />
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </p>
      )}

      <div className="admin-card">
        {loading ? (
          <p className="admin-empty">Loading customers…</p>
        ) : customers.length === 0 ? (
          <p className="admin-empty">No customers found yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Notes</th>
                  <th>Added</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.phone}</td>
                    <td className="cell-sub">{c.notes ? c.notes.slice(0, 60) : '—'}</td>
                    <td>{new Date(c.created_at).toLocaleDateString()}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openCustomer(c)}
                      >
                        History
                      </button>
                      <a
                        className="icon-btn whatsapp"
                        title="Open WhatsApp"
                        href={customerWhatsApp({ name: c.name, phone: c.phone })}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle size={16} />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="admin-modal-backdrop" onClick={() => setSelected(null)}>
          <div className="admin-modal" onClick={(ev) => ev.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>{selected.name}</h3>
              <button type="button" className="icon-btn" onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>

            <p className="cell-sub" style={{ marginBottom: '1rem' }}>
              Phone: <strong>{selected.phone}</strong>
            </p>

            <div className="field" style={{ marginBottom: '1rem' }}>
              <label htmlFor="cust-notes">Notes (avoid Aadhaar, OTPs or passwords)</label>
              <textarea
                id="cust-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add follow-up notes or preferences…"
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
                disabled={savingNotes}
                onClick={handleSaveNotes}
              >
                {savingNotes ? 'Saving…' : 'Save notes'}
              </button>
            </div>

            <h4 style={{ marginBottom: '0.5rem' }}>Enquiry history</h4>
            {history.length === 0 ? (
              <p className="admin-empty" style={{ padding: '0.75rem 0' }}>
                No linked enquiries found.
              </p>
            ) : (
              <ul className="history-list">
                {history.map((h) => (
                  <li key={h.id}>
                    <div>
                      <strong>{h.service}</strong>
                      <span className="cell-sub"> — {new Date(h.created_at).toLocaleDateString()}</span>
                    </div>
                    <span className={`status-badge status-${h.status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {h.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="admin-modal-actions">
              <a
                className="btn btn-primary"
                href={customerWhatsApp({ name: selected.name, phone: selected.phone })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} /> Open WhatsApp
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
