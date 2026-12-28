import { useEffect, useState } from 'react'
import { Plus, Edit3, Power, X, RefreshCw } from 'lucide-react'
import { fetchServicesAdmin, upsertService, setServiceActive } from '../../lib/api.js'
import { categories } from '../../data/services.js'

const EMPTY_FORM = { id: undefined, title: '', category: 'government', description: '', is_active: true }

export default function ServicesPanel() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalError, setModalError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState(null) // null when modal closed
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await fetchServicesAdmin()
      setServices(data)
    } catch (err) {
      setError(err?.message || 'Could not load services.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function handleSave(e) {
    e.preventDefault()
    if (saving) return
    if (!form.title.trim() || !form.category) {
      setModalError('Service title and category are required.')
      return
    }
    setSaving(true)
    setModalError('')
    setError('')
    setSuccess('')
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category,
        description: (form.description || '').trim(),
        is_active: Boolean(form.is_active),
      }
      if (form.id) payload.id = form.id
      await upsertService(payload)
      const wasEdit = Boolean(form.id)
      setForm(null)
      setSuccess(wasEdit ? 'Service updated successfully.' : 'Service added successfully.')
      setTimeout(() => setSuccess(''), 4000)
      await load()
    } catch (err) {
      // Keep the modal open so unsaved changes are preserved, and show the
      // actual error inside the modal rather than behind the backdrop.
      // eslint-disable-next-line no-console
      console.error('[ServicesPanel] save failed:', err)
      setModalError(err?.message || 'Could not save service. Please check your permissions and try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleToggle(s) {
    setError('')
    try {
      await setServiceActive(s.id, !s.is_active)
      await load()
    } catch (err) {
      setError(err?.message || 'Could not update service status.')
    }
  }

  function categoryLabel(id) {
    return categories.find((c) => c.id === id)?.name || id
  }

  return (
    <div className="admin-panel">
      <div className="admin-panel-head">
        <div>
          <h2>Service management</h2>
          <p>Add, edit, activate or deactivate services shown on the public website.</p>
        </div>
        <div className="admin-panel-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setForm({ ...EMPTY_FORM })}>
            <Plus size={15} /> Add service
          </button>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {error}
        </p>
      )}
      {success && (
        <p className="form-success" role="status" style={{ marginBottom: '1rem' }}>
          {success}
        </p>
      )}

      <div className="admin-card">
        {loading ? (
          <p className="admin-empty">Loading services…</p>
        ) : services.length === 0 ? (
          <p className="admin-empty">No services found. Click “Add service” or run the seed migration.</p>
        ) : (
          <>
            {/* Desktop table layout */}
            <div className="table-wrap services-table-desktop">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.title}</strong>
                        {s.description && <div className="cell-sub">{s.description}</div>}
                      </td>
                      <td>{categoryLabel(s.category)}</td>
                      <td>
                        <span className={`status-badge ${s.is_active ? 'status-completed' : 'status-rejected'}`}>
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit service"
                          onClick={() => {
                            setModalError('')
                            setForm({ ...s })
                          }}
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title={s.is_active ? 'Deactivate' : 'Activate'}
                          onClick={() => handleToggle(s)}
                        >
                          <Power size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile card layout */}
            <div className="services-cards-mobile">
              {services.map((s) => (
                <article key={s.id} className="service-admin-card">
                  <div className="service-admin-card-head">
                    <h3>{s.title}</h3>
                    <span className={`status-badge ${s.is_active ? 'status-completed' : 'status-rejected'}`}>
                      {s.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="service-admin-card-cat">{categoryLabel(s.category)}</div>
                  {s.description && <p className="service-admin-card-desc">{s.description}</p>}
                  <div className="service-admin-card-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setModalError('')
                        setForm({ ...s })
                      }}
                    >
                      <Edit3 size={15} /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleToggle(s)}
                    >
                      <Power size={15} /> {s.is_active ? 'Deactivate' : 'Activate'}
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
              <h3>{form.id ? 'Edit service' : 'Add service'}</h3>
              <button type="button" className="icon-btn" onClick={() => setForm(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="admin-login-form">
              <div className="field">
                <label htmlFor="svc-title">Service title *</label>
                <input
                  id="svc-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. PAN Card Application"
                />
              </div>

              <div className="field">
                <label htmlFor="svc-cat">Category *</label>
                <select
                  id="svc-cat"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="svc-desc">Description</label>
                <textarea
                  id="svc-desc"
                  rows={3}
                  value={form.description || ''}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Short description shown on the service card."
                />
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                <span>Active (visible on public website)</span>
              </label>

              {modalError && (
                <p className="form-error" role="alert">
                  {modalError}
                </p>
              )}

              <div className="admin-modal-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save service'}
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
