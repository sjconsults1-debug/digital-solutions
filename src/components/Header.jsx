import { useEffect, useState } from 'react'
import {
  Menu,
  X,
  ShieldCheck,
  Home,
  Briefcase,
  Info,
  ListChecks,
  HelpCircle,
  Phone,
  Mail,
} from 'lucide-react'
import { SITE } from '../config.js'
import { navigate } from '../lib/navigate.js'

const LINKS = [
  { label: 'Home', path: '/', route: 'home', icon: Home },
  { label: 'Services', path: '/services', route: 'services', icon: Briefcase },
  { label: 'About Us', path: '/about', route: 'about', icon: Info },
  { label: 'How It Works', path: '/#how-it-works', route: 'how-it-works', icon: ListChecks },
  { label: 'Track Order', path: '/track-order', route: 'track-order', icon: ListChecks },
  { label: 'FAQ', path: '/faq', route: 'faq', icon: HelpCircle },
  { label: 'Contact Us', path: '/contact', route: 'contact', icon: Phone },
]

export default function Header({ currentRoute = 'home' }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.body.classList.add('drawer-open')
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.classList.remove('drawer-open')
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function go(e, path) {
    e.preventDefault()
    setOpen(false)
    if (path === '/#how-it-works') {
      navigate('/')
      setTimeout(() => {
        const el = document.getElementById('how-it-works')
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 80)
      return
    }
    navigate(path)
  }

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="/" onClick={(e) => go(e, '/')}>
            <span className="brand-mark"><ShieldCheck size={18} /></span>
            <span className="brand-text">{SITE.name}</span>
          </a>

          <nav className="nav desktop-nav" aria-label="Main navigation">
            {LINKS.filter((l) => l.route !== 'how-it-works').map((l) => {
              const isActive = currentRoute === l.route
              return (
                <a
                  key={l.path}
                  href={l.path}
                  className={isActive ? 'nav-link-active' : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => go(e, l.path)}
                >
                  {l.label}
                </a>
              )
            })}
            <a className="header-email" href={`mailto:${SITE.email}`} title={SITE.email}>
              <Mail size={14} /> {SITE.email}
            </a>
            <a
              href="/contact"
              className="btn btn-primary nav-cta"
              onClick={(e) => go(e, '/contact')}
            >
              Enquire Now
            </a>
          </nav>

          <button
            type="button"
            className="nav-toggle"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-sidebar"
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile slide-out left sidebar + backdrop */}
      <div
        className={`mobile-drawer-backdrop ${open ? 'open' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden={!open}
      />
      <aside
        id="mobile-sidebar"
        className={`mobile-drawer ${open ? 'open' : ''}`}
        aria-label="Mobile navigation"
        aria-hidden={!open}
      >
        <div className="mobile-drawer-head">
          <a className="brand" href="/" onClick={(e) => go(e, '/')}>
            <span className="brand-mark"><ShieldCheck size={18} /></span>
            <span className="brand-text">{SITE.name}</span>
          </a>
          <button
            type="button"
            className="mobile-drawer-close"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="mobile-drawer-nav">
          {LINKS.map((l) => {
            const Icon = l.icon
            const isActive = currentRoute === l.route
            return (
              <a
                key={l.path}
                href={l.path}
                className={`mobile-drawer-link ${isActive ? 'active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => go(e, l.path)}
              >
                <Icon size={18} />
                <span>{l.label}</span>
              </a>
            )
          })}
        </nav>

        <div className="mobile-drawer-foot">
          <a
            href="/contact"
            className="btn btn-primary btn-block"
            onClick={(e) => go(e, '/contact')}
          >
            Enquire Now
          </a>
          <a className="mobile-drawer-email" href={`mailto:${SITE.email}`}>
            <Mail size={15} /> {SITE.email}
          </a>
        </div>
      </aside>
    </>
  )
}
