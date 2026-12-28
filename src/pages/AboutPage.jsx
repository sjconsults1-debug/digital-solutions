import { ShieldCheck, MapPin, MessageCircle, FileCheck2 } from 'lucide-react'
import { SITE } from '../config.js'
import { navigate } from '../lib/navigate.js'
import { whatsAppUrl } from '../lib/whatsapp.js'

export default function AboutPage() {
  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">About Us</span>
          <h1>{SITE.name}</h1>
          <p>
            A trusted private digital service and documentation assistance centre based in{' '}
            <strong>{SITE.location}</strong>.
          </p>
        </div>

        <div className="page-card">
          <h2>How we help</h2>
          <p>
            We assist individuals, students, families, and small businesses with online
            applications, form filling, document checklists, and digital service guidance.
            Our goal is to make everyday online procedures clear, accurate, and stress-free.
          </p>

          <div className="info-grid">
            <div className="info-tile">
              <FileCheck2 size={20} />
              <h3>Clear Guidance</h3>
              <p>We share document checklists and confirm requirements before you apply.</p>
            </div>
            <div className="info-tile">
              <ShieldCheck size={20} />
              <h3>Privacy First</h3>
              <p>We never ask for your OTPs, passwords, or unnecessary sensitive data online.</p>
            </div>
            <div className="info-tile">
              <MapPin size={20} />
              <h3>Local Support</h3>
              <p>Serving Kambipura, Bengaluru, Karnataka, India with English web support.</p>
            </div>
          </div>

          <h2>Important Disclaimer</h2>
          <p>
            {SITE.name} is an independent private assistance service. We are <strong>not</strong>{' '}
            a government department, agency, or official portal. Government fees are paid directly
            to official portals. Please verify eligibility rules and timelines against official
            sources.
          </p>

          <div className="hero-actions" style={{ marginBottom: 0 }}>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/services')}>
              Explore Services
            </button>
            <a
              className="btn btn-ghost"
              href={whatsAppUrl(`Hello ${SITE.name}, I would like to know more about your services.`)}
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
