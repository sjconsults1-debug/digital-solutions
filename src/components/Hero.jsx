import { ShieldCheck, Search, MessageCircle } from 'lucide-react'
import { SITE } from '../config.js'

export default function Hero() {
  return (
    <section className="hero" id="top">
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="eyebrow">Private assistance service</span>
          <h1>
            Digital paperwork, <span className="accent">made simple</span>.
          </h1>
          <p className="lede">
            {SITE.name} helps you apply for government services, complete KYC,
            fill exam forms and manage your documents — guided, step by step.
          </p>

          <div className="hero-actions">
            <a className="btn btn-primary" href="#enquiry">Start an enquiry</a>
            <a className="btn btn-ghost" href="#services">Browse services</a>
          </div>

          <ul className="hero-points">
            <li><ShieldCheck size={18} /> Not a government website</li>
            <li><Search size={18} /> Search 30+ services</li>
            <li><MessageCircle size={18} /> Chat on WhatsApp</li>
          </ul>
        </div>

        <div className="hero-card" aria-hidden="true">
          <div className="hero-card-top">
            <span className="dot" /> <span className="dot" /> <span className="dot" />
            <span className="hero-card-label">How it works</span>
          </div>
          <ol className="steps">
            <li><strong>1. Search</strong> the service you need.</li>
            <li><strong>2. Enquire</strong> with your details.</li>
            <li><strong>3. We guide</strong> you through documents &amp; submission.</li>
          </ol>
        </div>
      </div>
    </section>
  )
}
