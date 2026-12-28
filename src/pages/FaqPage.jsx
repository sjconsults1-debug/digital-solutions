import { useEffect, useState } from 'react'
import { ChevronDown, MessageCircle } from 'lucide-react'
import { listFaqs } from '../services/faqsService.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import { SITE } from '../config.js'

export default function FaqPage() {
  const [faqs, setFaqs] = useState([])
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    listFaqs().then(setFaqs)
  }, [])

  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">FAQ</span>
          <h1>Frequently Asked Questions</h1>
          <p>Quick answers about our digital services, privacy, and enquiry process.</p>
        </div>

        <div className="faq-list">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id
            return (
              <div key={faq.id} className={`faq-item ${isOpen ? 'open' : ''}`}>
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  aria-expanded={isOpen}
                >
                  <span>{faq.question}</span>
                  <ChevronDown size={18} />
                </button>
                {isOpen && <div className="faq-answer">{faq.answer}</div>}
              </div>
            )
          })}
        </div>

        <div className="page-card" style={{ marginTop: '2rem', textAlign: 'center' }}>
          <h3>Still have a question?</h3>
          <p>Message us directly on WhatsApp for human assistance.</p>
          <a
            className="btn btn-primary"
            href={whatsAppUrl(`Hello ${SITE.name}, I have a question about your services.`)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} /> Ask on WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}
