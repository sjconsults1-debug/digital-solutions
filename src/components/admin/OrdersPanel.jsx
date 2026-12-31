import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  RefreshCw,
  Eye,
  MessageCircle,
  Copy,
  Check,
  KeyRound,
  AlertCircle,
  X,
} from 'lucide-react'
import {
  ORDER_STATUSES,
  DEFAULT_PUBLIC_MESSAGES,
  updateOrderStatus,
  updateOrderAdminFields,
  resetOrderAccessCode,
} from '../../lib/ordersService.js'
import { orderStatusWhatsApp } from '../../lib/whatsapp.js'
import {
  ALL_INDIA,
  APPLICANT_CATEGORIES,
  INDIAN_STATES_AND_UTS,
  documentsForService,
  fetchOrderDocuments,
  fetchServiceDocuments,
  filterDocuments,
  setOrderDocumentReceipt,
} from '../../lib/serviceDocumentsService.js'

function statusClass(status) {
  return `status-${status.toLowerCase().replace(/\s+/g, '-')}`
}

export default function OrdersPanel({ orders, loading, onReload, onGoToDocuments }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('desc')
  const [selectedId, setSelectedId] = useState(null)
  const [statusDraft, setStatusDraft] = useState('')
  const [publicMessageDraft, setPublicMessageDraft] = useState('')
  const [requirementsDraft, setRequirementsDraft] = useState('')
  const [notesDraft, setNotesDraft] = useState('')
  const [oneTimeCode, setOneTimeCode] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [copied, setCopied] = useState(false)
  // Phase 9 order-document receipt tracking (staff-recorded receipt only;
  // never presented as official verification).
  const [orderRequirements, setOrderRequirements] = useState([])
  const [orderReceipts, setOrderReceipts] = useState([])
  const [orderDocsLoading, setOrderDocsLoading] = useState(false)
  const [orderDocsError, setOrderDocsError] = useState('')
  const [docsStateFilter, setDocsStateFilter] = useState(ALL_INDIA)
  const [docsApplicantFilter, setDocsApplicantFilter] = useState('all')
  const [receiptSavingId, setReceiptSavingId] = useState('')

  const selected = useMemo(
    () => orders.find((o) => o.id === selectedId) || null,
    [orders, selectedId],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = orders.filter((o) => {
      if (statusFilter && o.status !== statusFilter) return false
      if (!q) return true
      return (
        (o.order_reference || '').toLowerCase().includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.mobile_number || '').includes(q) ||
        (o.service_name || '').toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      const tA = new Date(a.created_at).getTime()
      const tB = new Date(b.created_at).getTime()
      return sortOrder === 'asc' ? tA - tB : tB - tA
    })
  }, [orders, search, statusFilter, sortOrder])

  const receiptsByRequirementId = useMemo(() => {
    const map = {}
    for (const receipt of orderReceipts) {
      if (receipt.requirement_id) map[receipt.requirement_id] = receipt
    }
    return map
  }, [orderReceipts])

  const visibleOrderDocuments = useMemo(() => {
    if (!selected) return []
    const forService = documentsForService(orderRequirements, selected.service_name)
    return filterDocuments(forService, {
      state: docsStateFilter,
      applicantCategory: docsApplicantFilter,
    })
  }, [orderRequirements, selected, docsStateFilter, docsApplicantFilter])

  useEffect(() => {
    if (!selected) return
    let mounted = true
    setOrderDocsLoading(true)
    setOrderDocsError('')
    Promise.all([
      fetchServiceDocuments({ includeInactive: false }),
      fetchOrderDocuments(selected.id),
    ])
      .then(([reqs, receipts]) => {
        if (!mounted) return
        setOrderRequirements(reqs)
        setOrderReceipts(receipts)
        setOrderDocsLoading(false)
      })
      .catch((err) => {
        if (!mounted) return
        setOrderRequirements([])
        setOrderReceipts([])
        setOrderDocsLoading(false)
        setOrderDocsError(
          `Document checklist/receipt tracking is not available yet (${err?.message || 'database error'}). ` +
            'The Phase 9 tables may not have been created yet — order management above is unaffected.',
        )
      })
    return () => {
      mounted = false
    }
    // Reload only when the opened order changes, not on every draft edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  async function handleReceiptToggle(requirement, received) {
    if (!selected || receiptSavingId) return
    setReceiptSavingId(requirement.id)
    setError('')
    try {
      await setOrderDocumentReceipt(selected.id, requirement, received)
      const receipts = await fetchOrderDocuments(selected.id)
      setOrderReceipts(receipts)
      flash(
        received
          ? `“${requirement.document_name}” marked as received (staff-recorded).`
          : `“${requirement.document_name}” marked as pending again.`,
      )
    } catch (err) {
      setError(err?.message || 'Could not update document receipt status.')
    } finally {
      setReceiptSavingId('')
    }
  }

  function openSelected(order) {
    setSelectedId(order.id)
    setDocsStateFilter(order.state?.trim() ? order.state.trim() : ALL_INDIA)
    setDocsApplicantFilter('all')
    setOrderDocsError('')
    setOrderRequirements([])
    setOrderReceipts([])
    setStatusDraft(order.status)
    setPublicMessageDraft('')
    setRequirementsDraft(order.pending_requirements || '')
    setNotesDraft(order.internal_notes || '')
    setOneTimeCode('')
    setError('')
    setNotice('')
  }

  function closeSelected() {
    setSelectedId(null)
    setOneTimeCode('')
    setError('')
    setNotice('')
  }

  function flash(message) {
    setNotice(message)
    setTimeout(() => setNotice(''), 4000)
  }

  async function handleStatusSave() {
    if (!selected) return
    setSaving(true)
    setError('')
    try {
      // Reset to default guidance only if admin did not type a custom message.
      const msg = publicMessageDraft.trim() || DEFAULT_PUBLIC_MESSAGES[statusDraft] || ''
      await updateOrderStatus(
        selected.id,
        statusDraft,
        msg,
        statusDraft === 'Documents Required' ? requirementsDraft.trim() || null : null,
      )
      setPublicMessageDraft('')
      await onReload()
      flash('Order status updated and recorded in history.')
    } catch (err) {
      setError(err?.message || 'Could not update order status.')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveFields() {
    if (!selected) return
    setSaving(true)
    setError('')
    try {
      await updateOrderAdminFields(selected.id, {
        internal_notes: notesDraft,
        pending_requirements: requirementsDraft,
      })
      await onReload()
      flash('Order notes saved (admin only).')
    } catch (err) {
      setError(err?.message || 'Could not save order notes.')
    } finally {
      setSaving(false)
    }
  }

  async function handleResetCode() {
    if (!selected) return
    if (!window.confirm('Generate a new verification code? The old code will stop working immediately.')) return
    setSaving(true)
    setError('')
    try {
      const code = await resetOrderAccessCode(selected.id)
      setOneTimeCode(code)
      flash('New verification code generated. Share it with the customer now — it will not be shown again.')
    } catch (err) {
      setError(err?.message || 'Could not reset the verification code.')
    } finally {
      setSaving(false)
    }
  }

  async function handleCopyCode() {
    if (!oneTimeCode) return
    try {
      await navigator.clipboard.writeText(oneTimeCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard may be blocked */
    }
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Service orders</h2>
          <p>Track orders converted from enquiries, update statuses and prepare WhatsApp updates.</p>
        </div>
        <div className="admin-panel-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReload}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      <div className="order-status-list" aria-label="Order counts by status">
        {ORDER_STATUSES.map((st) => {
          const count = orders.filter((o) => o.status === st).length
          return (
            <span key={st} className="order-status-chip">
              {st} <span>{count}</span>
            </span>
          )
        })}
      </div>

      <div className="admin-filters" style={{ marginTop: '1rem' }}>
        <div className="admin-search">
          <Search size={16} className="search-icon" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, customer, mobile or service…"
            aria-label="Search orders"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter orders by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} aria-label="Sort orders">
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="form-success" role="status">{notice}</p>}

      {loading ? (
        <p className="admin-empty">Loading orders…</p>
      ) : filtered.length === 0 ? (
        <p className="admin-empty">
          No service orders yet. Convert an enquiry from the Enquiries tab to create one.
        </p>
      ) : (
        <>
          <div className="table-wrap order-table-wrap" style={{ marginTop: '1rem' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order reference</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Created</th>
                  <th>Latest status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id}>
                    <td className="order-ref">{o.order_reference}</td>
                    <td>{o.customer_name}<div className="cell-sub">{o.mobile_number}</div></td>
                    <td>{o.service_name}</td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td><span className={`status-badge ${statusClass(o.status)}`}>{o.status}</span></td>
                    <td>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openSelected(o)}>
                        <Eye size={14} /> Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="order-cards" style={{ marginTop: '1rem' }}>
            {filtered.map((o) => (
              <div key={o.id} className="order-card">
                <div className="order-card-head">
                  <span className="order-ref">{o.order_reference}</span>
                  <span className={`status-badge ${statusClass(o.status)}`}>{o.status}</span>
                </div>
                <dl>
                  <div><dt>Customer</dt><dd>{o.customer_name} · {o.mobile_number}</dd></div>
                  <div><dt>Service</dt><dd>{o.service_name}</dd></div>
                  <div><dt>Created</dt><dd>{new Date(o.created_at).toLocaleDateString()}</dd></div>
                </dl>
                <div className="order-card-actions">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => openSelected(o)}>
                    <Eye size={14} /> Manage order
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {selected && (
        <div className="admin-modal-backdrop" role="presentation" onClick={closeSelected}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-label={`Manage order ${selected.order_reference}`} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>Order {selected.order_reference}</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={closeSelected} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <dl className="admin-detail-list">
              <div><dt>Customer</dt><dd>{selected.customer_name}</dd></div>
              <div><dt>Mobile</dt><dd>{selected.mobile_number}</dd></div>
              <div><dt>Service</dt><dd>{selected.service_name}</dd></div>
              {(selected.state || selected.district) && (
                <div><dt>Location</dt><dd>{[selected.district, selected.state].filter(Boolean).join(', ')}</dd></div>
              )}
              <div><dt>Status</dt><dd><span className={`status-badge ${statusClass(selected.status)}`}>{selected.status}</span></dd></div>
              <div><dt>Created</dt><dd>{new Date(selected.created_at).toLocaleString()}</dd></div>
              <div><dt>Last updated</dt><dd>{new Date(selected.updated_at || selected.created_at).toLocaleString()}</dd></div>
            </dl>

            <div className="field" style={{ marginTop: '1rem' }}>
              <label htmlFor="order-status-select">Update status</label>
              <select
                id="order-status-select"
                value={statusDraft}
                disabled={saving}
                onChange={(e) => setStatusDraft(e.target.value)}
              >
                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {statusDraft === 'Documents Required' && (
              <div className="field" style={{ marginTop: '0.75rem' }}>
                <label htmlFor="order-requirements">Pending requirements (shown to customer) *</label>
                <textarea
                  id="order-requirements"
                  rows={2}
                  value={requirementsDraft}
                  onChange={(e) => setRequirementsDraft(e.target.value)}
                  placeholder="List the exact documents or actions needed from the customer."
                />
              </div>
            )}

            <div className="field" style={{ marginTop: '0.75rem' }}>
              <label htmlFor="order-public-message">Public status message (optional, shown in tracking)</label>
              <textarea
                id="order-public-message"
                rows={2}
                value={publicMessageDraft}
                onChange={(e) => setPublicMessageDraft(e.target.value)}
                placeholder={`Defaults to: ${DEFAULT_PUBLIC_MESSAGES[statusDraft] || ''}`}
              />
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ marginTop: '0.75rem', alignSelf: 'flex-start' }}
              disabled={saving}
              onClick={handleStatusSave}
            >
              Save status
            </button>

            <div className="field" style={{ marginTop: '1rem' }}>
              <label htmlFor="order-internal-notes">Internal admin notes (never visible to customers)</label>
              <textarea
                id="order-internal-notes"
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Private notes for staff only."
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}
                disabled={saving}
                onClick={handleSaveFields}
              >
                Save notes &amp; requirements
              </button>
            </div>

            <div className="order-docs-section">
              <h4>Documents for this service</h4>
              <p className="cell-sub">
                Checklist for “{selected.service_name}”. Marking a document “received”
                only records that staff received it from the customer — it does{' '}
                <strong>not</strong> mean a government department has verified it.
                Pending documents below can be shared with the customer via the
                status / pending-requirements text above.
              </p>

              {orderDocsError ? (
                <p className="form-warning" role="alert">
                  <AlertCircle size={15} /> <span>{orderDocsError}</span>
                </p>
              ) : orderDocsLoading ? (
                <p className="cell-sub">Loading documents for this service…</p>
              ) : (
                <>
                  <div className="doc-filters">
                    <div className="field">
                      <label htmlFor="order-doc-state">State</label>
                      <select
                        id="order-doc-state"
                        value={docsStateFilter}
                        onChange={(e) => setDocsStateFilter(e.target.value)}
                      >
                        <option value={ALL_INDIA}>All India (any state)</option>
                        {!INDIAN_STATES_AND_UTS.includes(docsStateFilter) &&
                          docsStateFilter !== ALL_INDIA && (
                            <option value={docsStateFilter}>{docsStateFilter}</option>
                          )}
                        {INDIAN_STATES_AND_UTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="order-doc-applicant">Applicant</label>
                      <select
                        id="order-doc-applicant"
                        value={docsApplicantFilter}
                        onChange={(e) => setDocsApplicantFilter(e.target.value)}
                      >
                        {APPLICANT_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {visibleOrderDocuments.length === 0 ? (
                    <p className="cell-sub">
                      No active checklist documents match this service/state/applicant
                      yet.{' '}
                      {onGoToDocuments && (
                        <button type="button" className="btn-link" onClick={onGoToDocuments}>
                          Open Required Documents
                        </button>
                      )}
                    </p>
                  ) : (
                    <ul className="doc-list order-doc-list">
                      {visibleOrderDocuments.map((req) => {
                        const receipt = receiptsByRequirementId[req.id]
                        const received = receipt?.receipt_status === 'received'
                        return (
                          <li key={req.id} className="doc-item">
                            <div className="doc-item-main-static">
                              <span className="doc-item-text">
                                <strong>{req.document_name}</strong>
                                {req.description && (
                                  <span className="doc-item-desc">{req.description}</span>
                                )}
                                <span className="doc-item-meta">
                                  <span className={`doc-badge ${req.is_mandatory !== false ? 'doc-badge-mandatory' : 'doc-badge-optional'}`}>
                                    {req.is_mandatory !== false ? 'Mandatory' : 'Optional'}
                                  </span>
                                  <span className={`doc-badge ${received ? 'doc-badge-received' : 'doc-badge-pending'}`}>
                                    {received ? 'Received (staff-recorded)' : 'Pending'}
                                  </span>
                                  {received && receipt.received_at && (
                                    <span className="cell-sub">
                                      {new Date(receipt.received_at).toLocaleDateString()}
                                    </span>
                                  )}
                                </span>
                              </span>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={receiptSavingId === req.id}
                                onClick={() => handleReceiptToggle(req, !received)}
                              >
                                {receiptSavingId === req.id
                                  ? 'Saving…'
                                  : received
                                    ? 'Mark pending'
                                    : 'Mark received'}
                              </button>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </>
              )}
            </div>

            {oneTimeCode && (
              <div className="order-code-box">
                <strong>New tracking access code (shown once)</strong>
                <span className="order-ref">{oneTimeCode}</span>{' '}
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleCopyCode}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}

            <div className="order-detail-actions">
              <a
                className="btn btn-primary btn-sm"
                href={orderStatusWhatsApp({
                  reference: selected.order_reference,
                  customerName: selected.customer_name,
                  service: selected.service_name,
                  status: statusDraft,
                  pendingRequirements: requirementsDraft,
                  publicMessage: publicMessageDraft.trim() || DEFAULT_PUBLIC_MESSAGES[statusDraft] || '',
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={15} /> Prepare WhatsApp update
              </a>
              <button type="button" className="btn btn-ghost btn-sm" disabled={saving} onClick={handleResetCode}>
                <KeyRound size={15} /> Reset access code
              </button>
            </div>
            <p className="form-note" style={{ marginTop: 8 }}>
              <AlertCircle size={14} /> WhatsApp opens with a pre-filled message — press Send inside WhatsApp.
              Nothing is delivered automatically.
            </p>

            <h4 style={{ marginTop: '1.25rem' }}>Status history</h4>
            {selected.history.length === 0 ? (
              <p className="cell-sub">No status history recorded yet.</p>
            ) : (
              <ul className="history-list">
                {selected.history.map((h) => (
                  <li key={h.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <strong>{h.status}</strong>
                      <span className="cell-sub">{new Date(h.created_at).toLocaleString()}</span>
                    </div>
                    {h.public_message && <span className="cell-sub">{h.public_message}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
