import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Inbox,
  Briefcase,
  Users,
  ClipboardList,
  FileText,
  LogOut,
  ArrowLeft,
  ShieldCheck,
  Menu,
  X,
  Mail,
  Phone,
} from 'lucide-react'
import { useAuth } from '../../lib/AuthContext.jsx'
import { fetchEnquiries } from '../../lib/api.js'
import { fetchServiceOrders } from '../../lib/ordersService.js'
import { navigate } from '../../lib/navigate.js'
import { SITE } from '../../config.js'
import OverviewPanel from './OverviewPanel.jsx'
import EnquiriesPanel from './EnquiriesPanel.jsx'
import OrdersPanel from './OrdersPanel.jsx'
import ServiceDocumentsPanel from './ServiceDocumentsPanel.jsx'
import ServicesPanel from './ServicesPanel.jsx'
import CustomersPanel from './CustomersPanel.jsx'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'documents', label: 'Required Documents', icon: FileText },
  { id: 'customers', label: 'Customers', icon: Users },
]

export default function AdminDashboard() {
  const { session, signOut } = useAuth()
  const [tab, setTab] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [enquiries, setEnquiries] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadEnquiries() {
    setLoading(true)
    setError('')
    try {
      const data = await fetchEnquiries()
      setEnquiries(data)
    } catch (err) {
      setError(err?.message || 'Could not load enquiries.')
    } finally {
      setLoading(false)
    }
  }

  async function loadOrders() {
    try {
      const data = await fetchServiceOrders()
      setOrders(data)
    } catch (err) {
      // Do not hide a failed orders load: show a clear notice instead of
      // pretending there are zero orders (e.g. migration not yet applied).
      setError(`Could not load service orders: ${err?.message || 'database error'}`)
    }
  }

  async function reloadAll() {
    await Promise.all([loadEnquiries(), loadOrders()])
  }

  useEffect(() => {
    reloadAll()
  }, [])

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="admin-brand">
          <ShieldCheck size={22} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong>{SITE.name}</strong>
            <span>Admin Console</span>
          </div>
          <button
            type="button"
            className="admin-mobile-toggle"
            aria-label={mobileNavOpen ? 'Close admin menu' : 'Open admin menu'}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((o) => !o)}
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {TABS.map((t) => {
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                className={`admin-nav-item ${tab === t.id ? 'active' : ''}`}
                onClick={() => {
                  setTab(t.id)
                  setMobileNavOpen(false)
                }}
              >
                <Icon size={18} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="admin-sidebar-foot">
          <div className="admin-contact-block" aria-label="Business contact settings">
            <strong>Business contact</strong>
            <a href={`mailto:${SITE.email}`}><Mail size={12} /> {SITE.email}</a>
            <a href={`tel:+917411299974`}><Phone size={12} /> {SITE.phoneDisplay}</a>
          </div>
          <button
            type="button"
            className="admin-nav-item"
            onClick={() => navigate('/')}
          >
            <ArrowLeft size={18} />
            <span>Public website</span>
          </button>
          <button
            type="button"
            className="admin-nav-item logout"
            onClick={() => signOut()}
          >
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
          {session?.user?.email && (
            <p className="admin-user-email">{session.user.email}</p>
          )}
        </div>
      </aside>

      <main className="admin-main">
        {error && (
          <p className="form-error" role="alert" style={{ marginBottom: '1rem' }}>
            {error}
          </p>
        )}

        {tab === 'overview' && (
          <OverviewPanel
            enquiries={enquiries}
            orders={orders}
            loading={loading}
            onGoToEnquiries={() => setTab('enquiries')}
            onGoToOrders={() => setTab('orders')}
          />
        )}
        {tab === 'enquiries' && (
          <EnquiriesPanel
            enquiries={enquiries}
            orders={orders}
            loading={loading}
            onReload={reloadAll}
          />
        )}
        {tab === 'orders' && (
          <OrdersPanel
            orders={orders}
            loading={loading}
            onReload={reloadAll}
            onGoToDocuments={() => setTab('documents')}
          />
        )}
        {tab === 'services' && <ServicesPanel />}
        {tab === 'documents' && <ServiceDocumentsPanel />}
        {tab === 'customers' && <CustomersPanel />}
      </main>
    </div>
  )
}
