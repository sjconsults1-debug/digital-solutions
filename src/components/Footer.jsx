import { ShieldAlert, Lock, Mail, Phone, MapPin } from 'lucide-react'
import { SITE } from '../config.js'
import { navigate } from '../lib/navigate.js'

export default function Footer() {
  function go(e, path) {
    e.preventDefault()
    navigate(path)
  }

  return (
    <footer className="site-footer" id="disclaimer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <h3>{SITE.name}</h3>
          <p>{SITE.tagline}</p>
          <p className="footer-meta"><MapPin size={14} /> {SITE.location}</p>
          <a className="footer-mail" href="tel:+917411299974">
            <Phone size={15} /> {SITE.phoneDisplay}
          </a>
          <a className="footer-mail" href={`mailto:${SITE.email}`}>
            <Mail size={15} /> {SITE.email}
          </a>
        </div>

        <div className="footer-col">
          <h4>Quick Links</h4>
          <ul className="footer-list">
            <li><a href="/" onClick={(e) => go(e, '/')}>Home</a></li>
            <li><a href="/about" onClick={(e) => go(e, '/about')}>About Us</a></li>
            <li><a href="/services" onClick={(e) => go(e, '/services')}>Services</a></li>
            <li><a href="/faq" onClick={(e) => go(e, '/faq')}>FAQ</a></li>
            <li><a href="/contact" onClick={(e) => go(e, '/contact')}>Contact Us</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Disclaimer</h4>
          <p>
            {SITE.name} is a private assistance service. We are <strong>not</strong> a
            government website and are not affiliated with any government department.
            Government fees are paid directly to official portals.
          </p>
        </div>

        <div className="footer-col">
          <h4>Legal & Safety</h4>
          <ul className="footer-list">
            <li><a href="/privacy" onClick={(e) => go(e, '/privacy')}>Privacy Policy</a></li>
            <li><a href="/terms" onClick={(e) => go(e, '/terms')}>Terms & Conditions</a></li>
            <li><ShieldAlert size={15} /> Never share OTPs or passwords.</li>
            <li><Lock size={15} /> Demo mode — local storage only.</li>
          </ul>
        </div>
      </div>

      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {SITE.name}. Private assistance service — not a government website.</span>
        {import.meta.env.DEV && (
          <span>
            <a href="/admin" onClick={(e) => go(e, '/admin')}>
              Admin Dashboard (Dev Demo)
            </a>
          </span>
        )}
      </div>
    </footer>
  )
}
