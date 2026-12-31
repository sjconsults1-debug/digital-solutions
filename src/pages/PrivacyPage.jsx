import { SITE } from '../config.js'

export default function PrivacyPage() {
  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">Legal</span>
          <h1>Privacy Policy</h1>
          <p>Demo stage notice — please read how information is handled right now.</p>
        </div>

        <div className="page-card prose">
          <h2>1. Current Demo Mode</h2>
          <p>
            This version of {SITE.name} operates in <strong>local demo mode</strong> without an
            active external database or authentication backend. Demo enquiries and settings are
            stored only in your browser’s <code>localStorage</code> and are <strong>not</strong>{' '}
            permanently saved, encrypted, or synchronized across devices.
          </p>

          <h2>2. Information We Do Not Collect</h2>
          <p>Please do <strong>not</strong> enter any of the following on this website:</p>
          <ul>
            <li>Aadhaar numbers or identity document scans</li>
            <li>One-Time Passwords (OTPs)</li>
            <li>Passwords or banking PINs</li>
            <li>Card numbers or confidential financial credentials</li>
          </ul>

          <h2>3. WhatsApp Links</h2>
          <p>
            When you click a WhatsApp button or submit the enquiry form, your browser opens a
            click-to-chat link to <strong>{SITE.phoneDisplay}</strong>. Sending the message is
            optional and happens inside WhatsApp under WhatsApp’s own privacy policy.
          </p>

          <h2>4. Contact</h2>
          <p>
            For questions about privacy, contact {SITE.name} ({SITE.location}) at{' '}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or call{' '}
            <strong>{SITE.phoneDisplay}</strong>.
          </p>
        </div>
      </div>
    </section>
  )
}
