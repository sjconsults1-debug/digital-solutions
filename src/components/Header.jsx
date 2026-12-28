import { useEffect, useState } from 'react'
import { Menu, X, ShieldCheck } from 'lucide-react'
import { SITE } from '../config.js'
import { navigate } from '../lib/navigate.js'

const LINKS = [
  { label: 'Home', path: '/', route: 'home' },
  { label: 'About', path: '/about', route: 'about' },
  { label: 'Services', path: '/services', route: 'services' },
  { label: 'FAQ', path: '/faq', route: 'faq' },
  { label: 'Contact', path: '/contact', route: 'contact' },
]

export default function Header({ currentRoute = 'home' }) {
  const [open, setOpen] = useState(false)

  function go(e, path) {
    e.preventDefault()
    setOpen(false)
    navigate(path)
  }

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="/" onClick={(e) => go(e, '/')}>
          <span className="brand-mark"><ShieldCheck size={18} /></span>
          <span className="brand-text">{SITE.name}</span>
        </a>

        <nav className={`nav ${open ? 'nav-open' : ''}`} aria-label="Main navigation">
          {LINKS.map((l) => {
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
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  )
}
