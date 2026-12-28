import { useMemo, useState } from 'react'
import { Search, MessageCircle, Eye, X, RefreshCw } from 'lucide-react'
import { ENQUIRY_STATUSES, updateEnquiryStatus } from '../../lib/api.js'
import { customerWhatsApp } from '../../lib/whatsapp.js'

export default function EnquiriesPanel({ enquiries, loading, onReload }) {
  const [search, setSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('desc')
  const [selected, setSelected] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')

  const serviceOptions = useMemo(() => {
    const set = new Set(enquiries.map((e) => e.service).filter(Boolean))
    return Array.from(set).sort()
  }, [enquiries])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = enquiries.filter((e) => {
      if (serviceFilter && e.service !== serviceFilter) return false
      if (statusFilter && e.status !== statusFilter) return false
      if (!q) return true
      return (
        (e.name || '').toLowerCase().includes(q) ||
        (e.phone || '').toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      const tA = new Date(a.created_at).getTime()
      const tB = new Date(b.created_at).getTime()
      return sortOrder === 'asc' ? tA - tB : tB - tA
    })
  }, [enquiries, search, serviceFilter, statusFilter, sortOrder])

  async function handleStatusChange(id, newStatus) {
    setError('')
    setSavingId(id)
    try {
      await updateEnquiryStatus(id, newStatus)
      await onReload()
      if (selected?.id === id) {
        setSelected((prev) => (prev ? { ...prev, status: newStatus, updated_at: new Date().toISOString() } : prev))
      }
    } catch (err) {
      setError(err?.message || 'Could not update enquiry status.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Enquiry management</h2>
          <p>Search, filter, update workflow statuses and open WhatsApp chats.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReload}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="admin-filters">
        <div className="admin-search">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or phone…"
            aria-label="Search enquiries"
          />
        </div>

        <select
          value={serviceFilter}
          onChange={(e) => setServiceFilter(e.target.value)}
          aria-label="Filter by service"
        >
          <option value="">All services</option>
          {serviceOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {ENQUIRY_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          aria-label="Sort by date"
        >
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>
      </div>

      {error && (
        <p className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </p>
      )}

      <div className="admin-card">
        {loading ? (
          <p className="admin-empty">Loading enquiries…</p>
        ) : filtered.length === 0 ? (
          <p className="admin-empty">No enquiries match your current filters.</p>
        ) : (
          <div className="table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={e.id}>
                    <td><strong>{e.name}</strong></td>
                    <td>{e.phone}</td>
                    <td>{e.service}</td>
                    <td>
                      <select
                        className={`status-select status-${e.status.toLowerCase().replace(/\s+/g, '-')}`}
                        value={e.status}
                        disabled={savingId === e.id}
                        onChange={(ev) => handleStatusChange(e.id, ev.target.value)}
                        aria-label={`Status for ${e.name}`}
                      >
                        {ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td>{new Date(e.created_at).toLocaleDateString()}</td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="icon-btn"
                        title="View details"
                        onClick={() => setSelected(e)}
                      >
                        <Eye size={16} />
                      </button>
                      <a
                        className="icon-btn whatsapp"
                        title="Open WhatsApp"
                        href={customerWhatsApp({ name: e.name, phone: e.phone, service: e.service })}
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
              <h3>Enquiry details</h3>
              <button type="button" className="icon-btn" onClick={() => setSelected(null)}>
                <X size={18} />
              </button>
            </div>

            <dl className="detail-list">
              <div><dt>Customer</dt><dd>{selected.name}</dd></div>
              <div><dt>Phone</dt><dd>{selected.phone}</dd></div>
              <div><dt>Service</dt><dd>{selected.service}</dd></div>
              <div>
                <dt>Status</dt>
                <dd>
                  <select
                    className={`status-select status-${selected.status.toLowerCase().replace(/\s+/g, '-')}`}
                    value={selected.status}
                    disabled={savingId === selected.id}
                    onChange={(ev) => handleStatusChange(selected.id, ev.target.value)}
                  >
                    {ENQUIRY_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </dd>
              </div>
              <div><dt>Submitted</dt><dd>{new Date(selected.created_at).toLocaleString()}</dd></div>
              <div><dt>Last updated</dt><dd>{new Date(selected.updated_at || selected.created_at).toLocaleString()}</dd></div>
              <div><dt>Message</dt><dd>{selected.message || 'No additional message provided.'}</dd></div>
            </dl>

            <div className="admin-modal-actions">
              <a
                className="btn btn-primary"
                href={customerWhatsApp({ name: selected.name, phone: selected.phone, service: selected.service })}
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
