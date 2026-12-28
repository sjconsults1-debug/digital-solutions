import { Lock, FileText, ShieldCheck, MessageCircle } from 'lucide-react'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { navigate } from '../lib/navigate.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import { SITE } from '../config.js'

export default function MyAccountPage() {
  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">Customer Portal</span>
          <h1>My Account</h1>
          <p>
            Optional customer accounts and secure document management are being prepared.
            You can still submit enquiries on WhatsApp without creating an account.
          </p>
        </div>

        <div className="page-card">
          <div className="info-grid">
            <div className="info-tile">
              <Lock size={20} />
              <h3>Private Authentication</h3>
              <p>
                {isSupabaseConfigured
                  ? 'Supabase Auth is configured. Customer portal tables and private storage bucket are awaiting approval.'
                  : 'Supabase is not configured in this environment.'}
              </p>
            </div>
            <div className="info-tile">
              <FileText size={20} />
              <h3>Secure Document Uploads</h3>
              <p>
                Public uploads are disabled. Only authenticated owners and verified admins
                will access PDF/JPG/PNG files via short-lived signed URLs.
              </p>
            </div>
            <div className="info-tile">
              <ShieldCheck size={20} />
              <h3>Privacy Protected</h3>
              <p>
                Never send OTPs, passwords, or Aadhaar details through unauthenticated forms.
              </p>
            </div>
          </div>

          <div className="hero-actions" style={{ marginBottom: 0 }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/track')}>
              Track a Request
            </button>
            <a
              className="btn btn-ghost"
              href={whatsAppUrl(`Hello ${SITE.name}, I need help with my service request.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
