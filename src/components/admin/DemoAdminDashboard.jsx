import { useEffect, useMemo, useState } from 'react'
import {
  LayoutDashboard,
  Inbox,
  Users,
  Briefcase,
  FileText,
  HelpCircle,
  Settings,
  ArrowLeft,
  ShieldAlert,
  MessageCircle,
  Search,
  Plus,
  Edit3,
  Power,
  Trash2,
  X,
} from 'lucide-react'
import { SITE } from '../../config.js'
import { navigate } from '../../lib/navigate.js'
import { customerWhatsApp } from '../../lib/whatsapp.js'
import {
  ENQUIRY_STATUSES,
  listEnquiries,
  updateEnquiry,
  clearDemoEnquiries,
} from '../../services/enquiriesService.js'
import { listCustomers, updateCustomerNotes } from '../../services/customersService.js'
import {
  listServices,
  saveService,
  serviceCategories,
  toggleServiceActive,
} from '../../services/servicesService.js'
import { listFaqs, saveFaq, deleteFaq } from '../../services/faqsService.js'
import ServiceDocumentsPanel from './ServiceDocumentsPanel.jsx'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'documents', label: 'Required Documents', icon: FileText },
  { id: 'faqs', label: 'FAQ Management', icon: HelpCircle },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function DemoAdminDashboard() {
  const [tab, setTab] = useState('overview')
  const [enquiries, setEnquiries] = useState([])
  const [customers, setCustomers] = useState([])
  const [services, setServices] = useState([])
  const [faqs, setFaqs] = useState([])

  // Enquiries filters
  const [enqSearch, setEnqSearch] = useState('')
  const [enqService, setEnqService] = useState('')
  const [enqStatus, setEnqStatus] = useState('')
  const [enqDate, setEnqDate] = useState('all')
  const [selectedEnq, setSelectedEnq] = useState(null)
  const [enqNotes, setEnqNotes] = useState('')

  // Customer search & modal
  const [custSearch, setCustSearch] = useState('')
  const [selectedCust, setSelectedCust] = useState(null)
  const [custNotes, setCustNotes] = useState('')

  // Service modal
  const [svcForm, setSvcForm] = useState(null)

  // FAQ modal
  const [faqForm, setFaqForm] = useState(null)

  async function refreshAll() {
    const [e, c, s, f] = await Promise.all([
      listEnquiries(),
      listCustomers(),
      listServices({ includeInactive: true }),
      listFaqs({ includeInactive: true }),
    ])
    setEnquiries(e)
    setCustomers(c)
    setServices(s)
    setFaqs(f)
  }

  useEffect(() => {
    refreshAll()
  }, [])

  const stats = useMemo(() => {
    const counts = { total: enquiries.length, New: 0, 'In Progress': 0, Completed: 0 }
    for (const e of enquiries) {
      if (counts[e.status] !== undefined) counts[e.status] += 1
    }
    return counts
  }, [enquiries])

  const filteredEnquiries = useMemo(() => {
    const q = enqSearch.trim().toLowerCase()
    const now = Date.now()
    return enquiries.filter((e) => {
      if (enqService && e.service !== enqService) return false
      if (enqStatus && e.status !== enqStatus) return false
      if (enqDate !== 'all') {
        const ageMs = now - new Date(e.created_at).getTime()
        const dayMs = 1000 * 60 * 60 * 24
        if (enqDate === 'today' && ageMs > dayMs) return false
        if (enqDate === '7d' && ageMs > dayMs * 7) return false
        if (enqDate === '30d' && ageMs > dayMs * 30) return false
      }
      if (!q) return true
      return (
        (e.name || '').toLowerCase().includes(q) ||
        (e.phone || '').toLowerCase().includes(q) ||
        (e.service || '').toLowerCase().includes(q)
      )
    })
  }, [enquiries, enqSearch, enqService, enqStatus, enqDate])

  const filteredCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q),
    )
  }, [customers, custSearch])

  async function handleStatusChange(id, status) {
    await updateEnquiry(id, { status })
    await refreshAll()
    if (selectedEnq?.id === id) setSelectedEnq((p) => (p ? { ...p, status } : p))
  }

  async function handleSaveEnqNotes() {
    if (!selectedEnq) return
    await updateEnquiry(selectedEnq.id, { internal_notes: enqNotes })
    await refreshAll()
    setSelectedEnq((p) => (p ? { ...p, internal_notes: enqNotes } : p))
  }

  async function handleSaveCustNotes() {
    if (!selectedCust) return
    await updateCustomerNotes(selectedCust.id, custNotes)
    await refreshAll()
    setSelectedCust((p) => (p ? { ...p, notes: custNotes } : p))
  }

  async function handleSaveService(e) {
    e.preventDefault()
    if (!svcForm.title?.trim()) return
    await saveService(svcForm)
    setSvcForm(null)
    await refreshAll()
  }

  async function handleSaveFaq(e) {
    e.preventDefault()
    if (!faqForm.question?.trim() || !faqForm.answer?.trim()) return
    await saveFaq(faqForm)
    setFaqForm(null)
    await refreshAll()
  }

  const serviceOptions = Array.from(new Set(enquiries.map((e) => e.service))).sort()

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <ShieldAlert size={22} />
          <div>
            <strong>{SITE.name}</strong>
            <span>DEMO MODE</span>
          </div>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                className={`admin-nav-item ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <Icon size={18} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="admin-sidebar-foot">
          <button
            type="button"
            className="admin-nav-item"
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={18} />
            <span>Back to website</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="demo-banner" role="alert">
          <ShieldAlert size={18} />
          <div>
            <strong>DEMO MODE — No Authentication Enabled.</strong> Data is stored locally in your
            browser only and is <strong>not</strong> secure or synced to a database. Do not enter
            real customer records or use this dashboard in production until Supabase Auth & RLS
            are connected.
          </div>
        </div>

        {tab === 'overview' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Dashboard Overview</h2>
                <p>Summary of temporary demo enquiries in this browser.</p>
              </div>
            </div>

            <div className="stat-grid">
              <div className="stat-card stat-blue">
                <div className="stat-body">
                  <span className="stat-value">{stats.total}</span>
                  <span className="stat-label">Total enquiries</span>
                </div>
              </div>
              <div className="stat-card stat-indigo">
                <div className="stat-body">
                  <span className="stat-value">{stats.New}</span>
                  <span className="stat-label">New enquiries</span>
                </div>
              </div>
              <div className="stat-card stat-amber">
                <div className="stat-body">
                  <span className="stat-value">{stats['In Progress']}</span>
                  <span className="stat-label">In progress</span>
                </div>
              </div>
              <div className="stat-card stat-green">
                <div className="stat-body">
                  <span className="stat-value">{stats.Completed}</span>
                  <span className="stat-label">Completed</span>
                </div>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-head">
                <h3>Recent Enquiries (Demo)</h3>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setTab('enquiries')}
                >
                  Manage all
                </button>
              </div>
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enquiries.slice(0, 5).map((e) => (
                      <tr key={e.id}>
                        <td><strong>{e.name}</strong></td>
                        <td>{e.service}</td>
                        <td>
                          <span className={`status-badge status-${e.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {e.status}
                          </span>
                        </td>
                        <td>{new Date(e.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'enquiries' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Enquiries (Demo)</h2>
                <p>Search, filter, update workflow status, add internal notes, or open WhatsApp.</p>
              </div>
            </div>

            <div className="admin-filters">
              <div className="admin-search">
                <Search size={16} className="search-icon" />
                <input
                  type="search"
                  value={enqSearch}
                  onChange={(e) => setEnqSearch(e.target.value)}
                  placeholder="Search name, phone or service…"
                />
              </div>
              <select value={enqService} onChange={(e) => setEnqService(e.target.value)}>
                <option value="">All services</option>
                {serviceOptions.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={enqStatus} onChange={(e) => setEnqStatus(e.target.value)} aria-label="Filter by status">
                <option value="">All statuses</option>
                {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={enqDate} onChange={(e) => setEnqDate(e.target.value)} aria-label="Filter by date">
                <option value="all">All dates</option>
                <option value="today">Last 24 hours</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
              </select>
            </div>

            <div className="admin-card">
              {filteredEnquiries.length === 0 ? (
                <p className="admin-empty">No enquiries match your filters.</p>
              ) : (
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th>Service</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredEnquiries.map((e) => (
                        <tr key={e.id}>
                          <td><strong>{e.name}</strong></td>
                          <td>{e.phone}</td>
                          <td>{e.service}</td>
                          <td>
                            <select
                              className={`status-select status-${e.status.toLowerCase().replace(/\s+/g, '-')}`}
                              value={e.status}
                              onChange={(ev) => handleStatusChange(e.id, ev.target.value)}
                            >
                              {ENQUIRY_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                          <td className="actions-cell">
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setSelectedEnq(e)
                                setEnqNotes(e.internal_notes || '')
                              }}
                            >
                              Details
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
          </div>
        )}

        {tab === 'customers' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Customers (Demo)</h2>
                <p>Demo customer list linked by phone number.</p>
              </div>
            </div>
            <div className="admin-filters">
              <div className="admin-search">
                <Search size={16} className="search-icon" />
                <input
                  type="search"
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                  placeholder="Search customer name or phone…"
                />
              </div>
            </div>
            <div className="admin-card">
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone</th>
                      <th>Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong></td>
                        <td>{c.phone}</td>
                        <td className="cell-sub">{c.notes || '—'}</td>
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setSelectedCust(c)
                              setCustNotes(c.notes || '')
                            }}
                          >
                            Notes
                          </button>
                          <a
                            className="icon-btn whatsapp"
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
            </div>
          </div>
        )}

        {tab === 'services' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Services Management (Demo)</h2>
                <p>Manage service catalogue, fees, document notes, and active status.</p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  setSvcForm({
                    title: '',
                    category: 'government',
                    description: '',
                    required_documents: 'Verify exact checklist before submission.',
                    eligibility: 'Check official guidelines.',
                    processing_time: 'Depends on department timeline.',
                    fee: 'Contact for pricing',
                    is_active: true,
                  })
                }
              >
                <Plus size={15} /> Add Service
              </button>
            </div>
            <div className="admin-card">
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Category</th>
                      <th>Fee</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {services.map((s) => (
                      <tr key={s.id}>
                        <td><strong>{s.title}</strong></td>
                        <td>{serviceCategories.find((c) => c.id === s.category)?.name || s.category}</td>
                        <td>{s.fee}</td>
                        <td>
                          <span className={`status-badge ${s.is_active ? 'status-completed' : 'status-rejected'}`}>
                            {s.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="actions-cell">
                          <button type="button" className="icon-btn" onClick={() => setSvcForm({ ...s })}>
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={async () => {
                              await toggleServiceActive(s.id, !s.is_active)
                              await refreshAll()
                            }}
                          >
                            <Power size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'documents' && <ServiceDocumentsPanel />}

        {tab === 'faqs' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>FAQ Management (Demo)</h2>
                <p>Edit questions and answers shown on the FAQ page and demo chatbot.</p>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setFaqForm({ question: '', answer: '', keywords: '', is_active: true })}
              >
                <Plus size={15} /> Add FAQ
              </button>
            </div>
            <div className="admin-card">
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Question</th>
                      <th>Answer</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faqs.map((f) => (
                      <tr key={f.id}>
                        <td><strong>{f.question}</strong></td>
                        <td className="cell-sub">{f.answer.slice(0, 90)}{f.answer.length > 90 ? '…' : ''}</td>
                        <td className="actions-cell">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() =>
                              setFaqForm({
                                ...f,
                                keywords: Array.isArray(f.keywords) ? f.keywords.join(', ') : f.keywords || '',
                              })
                            }
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={async () => {
                              await deleteFaq(f.id)
                              await refreshAll()
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="admin-panel">
            <div className="admin-panel-head">
              <div>
                <h2>Settings</h2>
                <p>Business configuration and demo storage controls.</p>
              </div>
            </div>
            <div className="page-card">
              <h3>Business Details</h3>
              <dl className="detail-list">
                <div><dt>Name</dt><dd>{SITE.name}</dd></div>
                <div><dt>Location</dt><dd>{SITE.location}</dd></div>
                <div><dt>WhatsApp</dt><dd>{SITE.phoneDisplay}</dd></div>
                <div><dt>Language</dt><dd>{SITE.language}</dd></div>
                <div><dt>Backend Mode</dt><dd>Local DEMO MODE (Supabase not connected yet)</dd></div>
              </dl>
              <div style={{ marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={async () => {
                    await clearDemoEnquiries()
                    await refreshAll()
                  }}
                >
                  Clear demo enquiries
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {selectedEnq && (
        <div className="admin-modal-backdrop" onClick={() => setSelectedEnq(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>Enquiry Details</h3>
              <button type="button" className="icon-btn" onClick={() => setSelectedEnq(null)}>
                <X size={18} />
              </button>
            </div>
            <dl className="detail-list">
              <div><dt>Name</dt><dd>{selectedEnq.name}</dd></div>
              <div><dt>Phone</dt><dd>{selectedEnq.phone}</dd></div>
              <div><dt>Service</dt><dd>{selectedEnq.service}</dd></div>
              <div><dt>Message</dt><dd>{selectedEnq.message || '—'}</dd></div>
              <div><dt>Status</dt><dd>{selectedEnq.status}</dd></div>
            </dl>
            <div className="field" style={{ marginTop: '1rem' }}>
              <label>Internal notes (demo)</label>
              <textarea rows={3} value={enqNotes} onChange={(e) => setEnqNotes(e.target.value)} />
            </div>
            <div className="admin-modal-actions">
              <button type="button" className="btn btn-primary" onClick={handleSaveEnqNotes}>
                Save notes
              </button>
              <a
                className="btn btn-ghost"
                href={customerWhatsApp({
                  name: selectedEnq.name,
                  phone: selectedEnq.phone,
                  service: selectedEnq.service,
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={16} /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {selectedCust && (
        <div className="admin-modal-backdrop" onClick={() => setSelectedCust(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>{selectedCust.name}</h3>
              <button type="button" className="icon-btn" onClick={() => setSelectedCust(null)}>
                <X size={18} />
              </button>
            </div>
            <p className="cell-sub">Phone: {selectedCust.phone}</p>
            <div className="field" style={{ marginTop: '1rem' }}>
              <label>Notes (avoid Aadhaar, OTPs, passwords)</label>
              <textarea rows={3} value={custNotes} onChange={(e) => setCustNotes(e.target.value)} />
            </div>
            <h4 style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>Enquiry history</h4>
            {enquiries.filter((e) => e.phone === selectedCust.phone).length === 0 ? (
              <p className="cell-sub">No linked demo enquiries for this phone number.</p>
            ) : (
              <ul className="history-list">
                {enquiries
                  .filter((e) => e.phone === selectedCust.phone)
                  .map((h) => (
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
              <button type="button" className="btn btn-primary" onClick={handleSaveCustNotes}>
                Save notes
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setSelectedCust(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {svcForm && (
        <div className="admin-modal-backdrop" onClick={() => setSvcForm(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>{svcForm.id ? 'Edit Service' : 'Add Service'}</h3>
              <button type="button" className="icon-btn" onClick={() => setSvcForm(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveService} className="admin-login-form">
              <div className="field">
                <label>Service name *</label>
                <input
                  value={svcForm.title}
                  onChange={(e) => setSvcForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Category</label>
                <select
                  value={svcForm.category}
                  onChange={(e) => setSvcForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {serviceCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Description</label>
                <textarea
                  rows={2}
                  value={svcForm.description || ''}
                  onChange={(e) => setSvcForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Required documents</label>
                <input
                  value={svcForm.required_documents || ''}
                  onChange={(e) => setSvcForm((f) => ({ ...f, required_documents: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Fee</label>
                <input
                  value={svcForm.fee || ''}
                  onChange={(e) => setSvcForm((f) => ({ ...f, fee: e.target.value }))}
                />
              </div>
              <div className="admin-modal-actions">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-ghost" onClick={() => setSvcForm(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {faqForm && (
        <div className="admin-modal-backdrop" onClick={() => setFaqForm(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>{faqForm.id ? 'Edit FAQ' : 'Add FAQ'}</h3>
              <button type="button" className="icon-btn" onClick={() => setFaqForm(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveFaq} className="admin-login-form">
              <div className="field">
                <label>Question *</label>
                <input
                  value={faqForm.question}
                  onChange={(e) => setFaqForm((f) => ({ ...f, question: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Answer *</label>
                <textarea
                  rows={3}
                  value={faqForm.answer}
                  onChange={(e) => setFaqForm((f) => ({ ...f, answer: e.target.value }))}
                />
              </div>
              <div className="field">
                <label>Keywords (comma-separated)</label>
                <input
                  value={faqForm.keywords || ''}
                  onChange={(e) => setFaqForm((f) => ({ ...f, keywords: e.target.value }))}
                />
              </div>
              <div className="admin-modal-actions">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-ghost" onClick={() => setFaqForm(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
