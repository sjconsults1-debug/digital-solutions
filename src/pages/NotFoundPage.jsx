import { FileQuestion, Home, Briefcase } from 'lucide-react'
import { navigate } from '../lib/navigate.js'

export default function NotFoundPage() {
  return (
    <section className="section">
      <div className="container narrow">
        <div className="page-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ display: 'inline-flex', padding: 14, borderRadius: 16, background: '#eef4fc', color: '#1f6fe0', marginBottom: 16 }}>
            <FileQuestion size={32} />
          </div>
          <h1>Page not found</h1>
          <p style={{ maxWidth: 440, margin: '0 auto 24px', color: 'var(--muted)' }}>
            The page you are looking for does not exist or may have been moved.
          </p>
          <div className="hero-actions" style={{ justifyContent: 'center', marginBottom: 0 }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
              <Home size={16} /> Go to Home
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/services')}>
              <Briefcase size={16} /> Browse Services
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
