import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Inbox,
  Briefcase,
  Users,
  LogOut,
  ArrowLeft,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react'
import { useAuth } from '../../lib/AuthContext.jsx'
import { fetchEnquiries } from '../../lib/api.js'
import { navigate } from '../../lib/navigate.js'
import { SITE } from '../../config.js'
import OverviewPanel from './OverviewPanel.jsx'
import EnquiriesPanel from './EnquiriesPanel.jsx'
import ServicesPanel from './ServicesPanel.jsx'
import CustomersPanel from './CustomersPanel.jsx'

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'services', label: 'Services', icon: Briefcase },
  { id: 'customers', label: 'Customers', icon: Users },
]

export default function AdminDashboard() {
  const { session, signOut } = useAuth()
  const [tab, setTab] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [enquiries, setEnquiries] = useState([])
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

  useEffect(() => {
    loadEnquiries()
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
            loading={loading}
            onGoToEnquiries={() => setTab('enquiries')}
          />
        )}
        {tab === 'enquiries' && (
          <EnquiriesPanel
            enquiries={enquiries}
            loading={loading}
            onReload={loadEnquiries}
          />
        )}
        {tab === 'services' && <ServicesPanel />}
        {tab === 'customers' && <CustomersPanel />}
      </main>
    </div>
  )
}
