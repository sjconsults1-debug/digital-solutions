import { useMemo, useState } from 'react'
import {
  Search, MessageCircle, Eye, X, RefreshCw, Download, Trash2,
  ClipboardCheck, Copy, Check,
} from 'lucide-react'
import {
  ENQUIRY_STATUSES,
  updateEnquiryStatus,
  updateEnquiryPriority,
  updateEnquiryNotes,
  deleteEnquiry,
} from '../../lib/api.js'
import { createOrderFromEnquiry } from '../../lib/ordersService.js'
import { customerWhatsApp } from '../../lib/whatsapp.js'

const PRIORITIES = ['Normal', 'High', 'Urgent']

function csvCell(v) {
  const s = String(v ?? '').replace(/"/g, '""')
  return `"${s}"`
}

function exportCsv(rows) {
  // Intentionally omits internal_notes and unnecessary sensitive fields by default.
  const header = ['Name', 'Mobile', 'Service', 'Status', 'Priority', 'Source', 'Created At']
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((e) =>
      [e.name, e.phone, e.service, e.status, e.priority || 'Normal', e.source || 'Website', e.created_at]
        .map(csvCell)
        .join(','),
    ),
  ]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `enquiries-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function EnquiriesPanel({ enquiries, orders = [], loading, onReload }) {
  const [search, setSearch] = useState('')
  const [serviceFilter, setServiceFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('desc')
  const [selected, setSelected] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [converting, setConverting] = useState(false)
  const [converted, setConverted] = useState(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const ordersByEnquiry = useMemo(() => {
    const map = new Map()
    for (const o of orders) {
      if (o.enquiry_id) map.set(o.enquiry_id, o)
    }
    return map
  }, [orders])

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

  async function handleConvertToOrder(enquiryId) {
    setConverting(true)
    setError('')
    try {
      const result = await createOrderFromEnquiry(enquiryId)
      if (result?.already_existed) {
        setNotice(`Order ${result.order_reference} already exists for this enquiry.`)
        setConverted(null)
      } else {
        setConverted(result)
        setNotice(`Order ${result.order_reference} created. Share the verification code below with the customer.`)
      }
      await onReload()
    } catch (err) {
      setError(err?.message || 'Could not convert this enquiry into an order.')
    } finally {
      setConverting(false)
    }
  }

  async function handleCopyCode() {
    if (!converted?.access_code) return
    try {
      await navigator.clipboard.writeText(converted.access_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard may be blocked */
    }
  }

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
        <div className="admin-panel-actions">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={filtered.length === 0}
            onClick={() => exportCsv(filtered)}
          >
            <Download size={15} /> Export CSV
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReload}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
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
      {notice && (
        <p className="form-success" role="status" style={{ marginBottom: '1rem' }}>
          {notice}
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
                    <td>
                      {new Date(e.created_at).toLocaleDateString()}
                      {ordersByEnquiry.has(e.id) && (
                        <div className="cell-sub order-ref">{ordersByEnquiry.get(e.id).order_reference}</div>
                      )}
                    </td>
                    <td className="actions-cell">
                      <button
                        type="button"
                        className="icon-btn"
                        title="View details"
                        onClick={() => {
                          setSelected(e)
                          setNotesDraft(e.internal_notes || '')
                          setConverted(null)
                          setError('')
                          setNotice('')
                        }}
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
              <div>
                <dt>Priority</dt>
                <dd>
                  <select
                    value={selected.priority || 'Normal'}
                    disabled={savingId === selected.id}
                    onChange={async (ev) => {
                      const p = ev.target.value
                      setSavingId(selected.id)
                      setError('')
                      try {
                        await updateEnquiryPriority(selected.id, p)
                        setSelected((prev) => (prev ? { ...prev, priority: p } : prev))
                        await onReload()
                        setNotice('Priority updated.')
                        setTimeout(() => setNotice(''), 3000)
                      } catch (err) {
                        setError(err?.message || 'Could not update priority.')
                      } finally {
                        setSavingId(null)
                      }
                    }}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </dd>
              </div>
              <div><dt>Submitted</dt><dd>{new Date(selected.created_at).toLocaleString()}</dd></div>
              <div><dt>Last updated</dt><dd>{new Date(selected.updated_at || selected.created_at).toLocaleString()}</dd></div>
              <div><dt>Message</dt><dd>{selected.message || 'No additional message provided.'}</dd></div>
            </dl>

            <div className="field" style={{ marginTop: '1rem' }}>
              <label htmlFor="admin-internal-notes">Internal notes (admin only)</label>
              <textarea
                id="admin-internal-notes"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add follow-up notes (never exposed publicly)."
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
                disabled={savingId === selected.id}
                onClick={async () => {
                  setSavingId(selected.id)
                  setError('')
                  try {
                    await updateEnquiryNotes(selected.id, notesDraft)
                    setSelected((prev) => (prev ? { ...prev, internal_notes: notesDraft } : prev))
                    await onReload()
                    setNotice('Internal notes saved.')
                    setTimeout(() => setNotice(''), 3000)
                  } catch (err) {
                    setError(err?.message || 'Could not save notes.')
                  } finally {
                    setSavingId(null)
                  }
                }}
              >
                Save notes
              </button>
            </div>

            <div className="admin-card" style={{ marginTop: '1rem', padding: '12px 14px' }}>
              <h4 style={{ margin: '0 0 8px' }}>Service order</h4>
              {ordersByEnquiry.has(selected.id) ? (
                <p className="cell-sub" style={{ margin: 0 }}>
                  Converted to order <span className="order-ref">{ordersByEnquiry.get(selected.id).order_reference}</span>{' '}
                  (status: <strong>{ordersByEnquiry.get(selected.id).status}</strong>). Manage it in the Orders tab.
                </p>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={converting}
                  onClick={() => handleConvertToOrder(selected.id)}
                >
                  <ClipboardCheck size={15} /> {converting ? 'Creating order…' : 'Convert to service order'}
                </button>
              )}
              {converted?.access_code && (
                <div className="order-code-box">
                  <strong>Order created — share this verification code once</strong>
                  <span className="order-ref">{converted.order_reference}</span> · code{' '}
                  <span className="order-ref">{converted.access_code}</span>{' '}
                  <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyCode}>
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy code'}
                  </button>
                </div>
              )}
            </div>

            <div className="admin-modal-actions">
              <a
                className="btn btn-primary"
                href={customerWhatsApp({ name: selected.name, phone: selected.phone, service: selected.service })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} /> Open WhatsApp
              </a>
              <button
                type="button"
                className="btn btn-danger"
                disabled={savingId === selected.id}
                onClick={async () => {
                  if (!window.confirm('Delete this enquiry permanently?')) return
                  setSavingId(selected.id)
                  setError('')
                  try {
                    await deleteEnquiry(selected.id)
                    setSelected(null)
                    await onReload()
                    setNotice('Enquiry deleted.')
                    setTimeout(() => setNotice(''), 3000)
                  } catch (err) {
                    setError(err?.message || 'Could not delete enquiry.')
                  } finally {
                    setSavingId(null)
                  }
                }}
              >
                <Trash2 size={16} /> Delete
              </button>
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
