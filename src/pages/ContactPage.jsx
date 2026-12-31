import { MapPin, Phone, MessageCircle, Mail, Clock, ShieldAlert } from 'lucide-react'
import { SITE } from '../config.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import EnquiryForm from '../components/EnquiryForm.jsx'

export default function ContactPage() {
  return (
    <>
      <section className="section">
        <div className="container narrow">
          <div className="section-head" style={{ textAlign: 'left' }}>
            <span className="eyebrow">Contact Us</span>
            <h1>Get in touch</h1>
            <p>Reach out by phone, WhatsApp, or submit an enquiry below.</p>
          </div>

          <div className="info-grid">
            <div className="info-tile">
              <MapPin size={20} />
              <h3>Location</h3>
              <p>{SITE.location}</p>
            </div>
            <div className="info-tile">
              <Phone size={20} />
              <h3>Phone / Call</h3>
              <p>
                <a href="tel:+917411299974">{SITE.phoneDisplay}</a>
              </p>
            </div>
            <div className="info-tile">
              <MessageCircle size={20} />
              <h3>WhatsApp</h3>
              <p>
                <a
                  href={whatsAppUrl(`Hello ${SITE.name}, I need help with a digital service.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open WhatsApp Chat
                </a>
              </p>
            </div>
            <div className="info-tile">
              <Mail size={20} />
              <h3>Email</h3>
              <p>
                <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
              </p>
            </div>
            <div className="info-tile">
              <Clock size={20} />
              <h3>Language</h3>
              <p>Website in {SITE.language}. Support available over WhatsApp & call.</p>
            </div>
            <div className="info-tile">
              <ShieldAlert size={20} />
              <h3>Safety Reminder</h3>
              <p>Do not send OTPs, passwords, or Aadhaar numbers through web forms.</p>
            </div>
          </div>

          <div className="hero-actions" style={{ marginTop: '1.5rem', marginBottom: 0 }}>
            <a className="btn btn-primary" href="tel:+917411299974">
              <Phone size={16} /> Call {SITE.phoneDisplay}
            </a>
            <a
              className="btn btn-ghost"
              href={whatsAppUrl(`Hello ${SITE.name}, I would like assistance with a service.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={16} /> WhatsApp Us
            </a>
          </div>
        </div>
      </section>

      <EnquiryForm />
    </>
  )
}
