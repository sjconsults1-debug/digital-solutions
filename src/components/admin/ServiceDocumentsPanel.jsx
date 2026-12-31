import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Edit3,
  Power,
  Trash2,
  X,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  FileText,
  AlertCircle,
} from 'lucide-react'
import { listServices } from '../../services/servicesService.js'
import {
  ALL_INDIA,
  APPLICANT_CATEGORIES,
  INDIAN_STATES_AND_UTS,
  createServiceDocument,
  deleteServiceDocument,
  documentsForService,
  fetchServiceDocuments,
  reorderServiceDocuments,
  setServiceDocumentActive,
  sortDocuments,
  updateServiceDocument,
} from '../../lib/serviceDocumentsService.js'

const EMPTY_FORM = {
  id: undefined,
  document_name: '',
  description: '',
  is_mandatory: true,
  display_order: 10,
  is_active: true,
  applicable_state: ALL_INDIA,
  applicant_category: 'all',
  last_reviewed_on: '',
}

function applicantLabel(value) {
  return APPLICANT_CATEGORIES.find((c) => c.value === value)?.label || value || 'All applicants'
}

export default function ServiceDocumentsPanel() {
  const [services, setServices] = useState([])
  const [selectedServiceId, setSelectedServiceId] = useState('')
  const [documents, setDocuments] = useState([])
  const [showInactive, setShowInactive] = useState(true)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)

  const selectedService = useMemo(
    () => services.find((s) => String(s.id) === String(selectedServiceId)) || null,
    [services, selectedServiceId],
  )

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [svcList, docs] = await Promise.all([
        listServices({ includeInactive: true }),
        fetchServiceDocuments({ includeInactive: true }),
      ])
      setServices(svcList)
      setDocuments(sortDocuments(docs))
      setSelectedServiceId((prev) => {
        if (prev && svcList.some((s) => String(s.id) === String(prev))) return prev
        return svcList[0] ? String(svcList[0].id) : ''
      })
    } catch (err) {
      // Most likely cause before Phase 9 is approved/applied: the proposed
      // tables do not exist yet. Say so plainly instead of hiding the error.
      setError(
        `Could not load required documents: ${err?.message || 'database error'}. ` +
          'If the Phase 9 migration (proposed 0007) has not been applied yet, ' +
          'this section will start working once it is applied by the database owner.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const visibleDocuments = useMemo(() => {
    const forService = documentsForService(documents, selectedService)
    return showInactive ? forService : forService.filter((d) => d.is_active !== false)
  }, [documents, selectedService, showInactive])

  function flash(message) {
    setSuccess(message)
    setTimeout(() => setSuccess(''), 4000)
  }

  function openAdd() {
    if (!selectedService) return
    setModalError('')
    const nextOrder = visibleDocuments.reduce((max, d) => Math.max(max, Number(d.display_order || 0)), 0) + 10
    setForm({ ...EMPTY_FORM, display_order: nextOrder })
  }

  function openEdit(doc) {
    setModalError('')
    setForm({
      id: doc.id,
      document_name: doc.document_name || '',
      description: doc.description || '',
      is_mandatory: doc.is_mandatory !== false,
      display_order: Number(doc.display_order ?? 0),
      is_active: doc.is_active !== false,
      applicable_state: doc.applicable_state || ALL_INDIA,
      applicant_category: doc.applicant_category || 'all',
      last_reviewed_on: doc.last_reviewed_on || '',
    })
  }

  async function handleSave(e) {
    e.preventDefault()
    if (saving || !selectedService) return
    setSaving(true)
    setModalError('')
    setError('')
    try {
      const payload = {
        document_name: form.document_name.trim(),
        description: (form.description || '').trim(),
        is_mandatory: Boolean(form.is_mandatory),
        display_order: Number(form.display_order || 0),
        is_active: Boolean(form.is_active),
        applicable_state: form.applicable_state || ALL_INDIA,
        applicant_category: form.applicant_category || 'all',
        last_reviewed_on: form.last_reviewed_on || null,
      }
      if (form.id) {
        await updateServiceDocument(form.id, payload, selectedService)
        flash('Document requirement updated.')
      } else {
        await createServiceDocument(payload, selectedService)
        flash('Document requirement added.')
      }
      setForm(null)
      await load()
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[ServiceDocumentsPanel] save failed:', err)
      setModalError(err?.message || 'Could not save document. Please check your permissions and try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(doc) {
    setError('')
    try {
      await setServiceDocumentActive(doc.id, doc.is_active === false)
      await load()
      flash(doc.is_active === false ? 'Document activated.' : 'Document deactivated (hidden from the public checklist).')
    } catch (err) {
      setError(err?.message || 'Could not update document status.')
    }
  }

  async function handleDelete(doc) {
    if (!window.confirm(`Delete “${doc.document_name}” permanently? Deactivating hides it without losing the record.`)) return
    setError('')
    try {
      await deleteServiceDocument(doc.id)
      await load()
      flash('Document deleted.')
    } catch (err) {
      setError(err?.message || 'Could not delete document.')
    }
  }

  async function handleMove(doc, direction) {
    const current = visibleDocuments
    const index = current.findIndex((d) => d.id === doc.id)
    const swapIndex = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || swapIndex < 0 || swapIndex >= current.length) return
    const reordered = [...current]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(swapIndex, 0, moved)
    setError('')
    try {
      await reorderServiceDocuments(reordered.map((d) => d.id))
      await load()
    } catch (err) {
      setError(err?.message || 'Could not reorder documents.')
    }
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Required Documents</h2>
          <p>
            Configure the indicative document checklist shown for each service.
            Only add requirements you have verified against official sources —
            never guess official requirements.
          </p>
        </div>
        <div className="admin-panel-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAdd} disabled={!selectedService}>
            <Plus size={15} /> Add document
          </button>
        </div>
      </div>

      <p className="form-note" style={{ marginBottom: '1rem' }}>
        <AlertCircle size={14} /> Customers see these lists as indicative guidance only —
        requirements may vary by department, state and applicant type. Deactivated
        documents are hidden from the public checklist.
      </p>

      {error && (
        <p className="form-error" role="alert" style={{ marginBottom: '1rem' }}>{error}</p>
      )}
      {success && (
        <p className="form-success" role="status" style={{ marginBottom: '1rem' }}>{success}</p>
      )}

      <div className="admin-filters">
        <div className="field" style={{ flex: '1 1 280px', marginBottom: 0 }}>
          <label htmlFor="doc-service-select">Service</label>
          <select
            id="doc-service-select"
            value={selectedServiceId}
            onChange={(e) => setSelectedServiceId(e.target.value)}
          >
            {services.length === 0 && <option value="">No services available</option>}
            {services.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.title || s.name}
              </option>
            ))}
          </select>
        </div>
        <label className="checkbox-row" style={{ alignSelf: 'flex-end', paddingBottom: 8 }}>
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          <span>Show inactive documents</span>
        </label>
      </div>

      <div className="admin-card" style={{ marginTop: '1rem' }}>
        {loading ? (
          <p className="admin-empty">Loading document requirements…</p>
        ) : !selectedService ? (
          <p className="admin-empty">No service is selected.</p>
        ) : visibleDocuments.length === 0 ? (
          <p className="admin-empty">
            <FileText size={20} aria-hidden="true" />
            <br />
            No documents configured for {selectedService.title || selectedService.name} yet.
            Click “Add document” to add a verified requirement.
          </p>
        ) : (
          <>
            <div className="table-wrap services-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Document</th>
                    <th>Type</th>
                    <th>Applies to</th>
                    <th>Status</th>
                    <th>Last reviewed</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleDocuments.map((doc, idx) => (
                    <tr key={doc.id}>
                      <td>
                        <div className="doc-reorder">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Move up"
                            disabled={idx === 0}
                            onClick={() => handleMove(doc, 'up')}
                          >
                            <ArrowUp size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Move down"
                            disabled={idx === visibleDocuments.length - 1}
                            onClick={() => handleMove(doc, 'down')}
                          >
                            <ArrowDown size={15} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <strong>{doc.document_name}</strong>
                        {doc.description && <div className="cell-sub">{doc.description}</div>}
                      </td>
                      <td>
                        <span className={`doc-badge ${doc.is_mandatory !== false ? 'doc-badge-mandatory' : 'doc-badge-optional'}`}>
                          {doc.is_mandatory !== false ? 'Mandatory' : 'Optional'}
                        </span>
                      </td>
                      <td>
                        {doc.applicable_state || ALL_INDIA}
                        <div className="cell-sub">{applicantLabel(doc.applicant_category)}</div>
                      </td>
                      <td>
                        <span className={`status-badge ${doc.is_active !== false ? 'status-completed' : 'status-rejected'}`}>
                          {doc.is_active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{doc.last_reviewed_on || '—'}</td>
                      <td className="actions-cell">
                        <button type="button" className="icon-btn" title="Edit document" onClick={() => openEdit(doc)}>
                          <Edit3 size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title={doc.is_active !== false ? 'Deactivate' : 'Activate'}
                          onClick={() => handleToggle(doc)}
                        >
                          <Power size={16} />
                        </button>
                        <button type="button" className="icon-btn" title="Delete document" onClick={() => handleDelete(doc)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="services-cards-mobile">
              {visibleDocuments.map((doc, idx) => (
                <article key={doc.id} className="service-admin-card">
                  <div className="service-admin-card-head">
                    <h3>{doc.document_name}</h3>
                    <span className={`doc-badge ${doc.is_mandatory !== false ? 'doc-badge-mandatory' : 'doc-badge-optional'}`}>
                      {doc.is_mandatory !== false ? 'Mandatory' : 'Optional'}
                    </span>
                  </div>
                  {doc.description && <p className="service-admin-card-desc">{doc.description}</p>}
                  <div className="cell-sub">
                    {doc.applicable_state || ALL_INDIA} · {applicantLabel(doc.applicant_category)}
                    {doc.last_reviewed_on ? ` · Reviewed ${doc.last_reviewed_on}` : ''}
                  </div>
                  <span className={`status-badge ${doc.is_active !== false ? 'status-completed' : 'status-rejected'}`}>
                    {doc.is_active !== false ? 'Active' : 'Inactive'}
                  </span>
                  <div className="service-admin-card-actions">
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(doc)}>
                      <Edit3 size={15} /> Edit
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleToggle(doc)}>
                      <Power size={15} /> {doc.is_active !== false ? 'Deactivate' : 'Activate'}
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDelete(doc)}>
                      <Trash2 size={15} /> Delete
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={idx === 0}
                      onClick={() => handleMove(doc, 'up')}
                    >
                      <ArrowUp size={15} /> Up
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={idx === visibleDocuments.length - 1}
                      onClick={() => handleMove(doc, 'down')}
                    >
                      <ArrowDown size={15} /> Down
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {form && (
        <div className="admin-modal-backdrop" onClick={() => setForm(null)}>
          <div className="admin-modal" onClick={(ev) => ev.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>{form.id ? 'Edit document' : 'Add document'}</h3>
              <button type="button" className="icon-btn" onClick={() => setForm(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="cell-sub" style={{ marginTop: -8 }}>
              Service: <strong>{selectedService?.title || selectedService?.name}</strong>
            </p>

            <form onSubmit={handleSave} className="admin-login-form">
              <div className="field">
                <label htmlFor="doc-name">Document name *</label>
                <input
                  id="doc-name"
                  type="text"
                  value={form.document_name}
                  onChange={(e) => setForm((f) => ({ ...f, document_name: e.target.value }))}
                  placeholder="Name exactly as you verified it"
                />
              </div>

              <div className="field">
                <label htmlFor="doc-desc">Description / instructions</label>
                <textarea
                  id="doc-desc"
                  rows={3}
                  value={form.description || ''}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Plain-language note for the customer, e.g. what this document is used for."
                />
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="doc-type">Mandatory or optional *</label>
                  <select
                    id="doc-type"
                    value={form.is_mandatory ? 'mandatory' : 'optional'}
                    onChange={(e) => setForm((f) => ({ ...f, is_mandatory: e.target.value === 'mandatory' }))}
                  >
                    <option value="mandatory">Mandatory</option>
                    <option value="optional">Optional</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="doc-order">Display order</label>
                  <input
                    id="doc-order"
                    type="number"
                    min="0"
                    max="9999"
                    value={form.display_order}
                    onChange={(e) => setForm((f) => ({ ...f, display_order: e.target.value }))}
                  />
                </div>
              </div>

              <div className="field-row">
                <div className="field">
                  <label htmlFor="doc-state-admin">Applicable state</label>
                  <select
                    id="doc-state-admin"
                    value={form.applicable_state}
                    onChange={(e) => setForm((f) => ({ ...f, applicable_state: e.target.value }))}
                  >
                    <option value={ALL_INDIA}>All India (applies everywhere)</option>
                    {INDIAN_STATES_AND_UTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="doc-category-admin">Applicant category</label>
                  <select
                    id="doc-category-admin"
                    value={form.applicant_category}
                    onChange={(e) => setForm((f) => ({ ...f, applicant_category: e.target.value }))}
                  >
                    {APPLICANT_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="doc-reviewed">Last-reviewed date</label>
                <input
                  id="doc-reviewed"
                  type="date"
                  value={form.last_reviewed_on || ''}
                  onChange={(e) => setForm((f) => ({ ...f, last_reviewed_on: e.target.value }))}
                />
                <span className="cell-sub">Set this to the date you verified this requirement against the official source.</span>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                <span>Active (visible on the public checklist)</span>
              </label>

              {modalError && (
                <p className="form-error" role="alert">{modalError}</p>
              )}

              <div className="admin-modal-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save document'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
