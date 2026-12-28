import { useEffect, useRef, useState } from 'react'
import { Bot, Send, User, MessageCircle } from 'lucide-react'
import { listFaqs } from '../services/faqsService.js'
import { listServices } from '../services/servicesService.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import { SITE } from '../config.js'

const GREETING =
  "Hi! I'm a rule-based demo assistant (not a live AI). Ask me about our services, document requirements, pricing, or privacy — or message us on WhatsApp for human help."

// Modular reply provider so a live AI API or AnythingLLM can replace this later
// without changing the Chatbot UI component.
async function defaultRuleBasedReply(message, faqs, services) {
  const text = message.toLowerCase()

  // 1) Check FAQ knowledge base (synced with Admin Dashboard FAQ Management)
  let bestFaq = null
  let bestScore = 0
  for (const faq of faqs) {
    let score = 0
    if (faq.question.toLowerCase().includes(text)) score += 5
    for (const kw of faq.keywords || []) {
      if (text.includes(kw.toLowerCase())) score += 2
    }
    if (score > bestScore) {
      bestScore = score
      bestFaq = faq
    }
  }
  if (bestFaq && bestScore > 0) return bestFaq.answer

  // 2) Check service catalogue for document/fee info
  const matchedService = services.find((s) => {
    const title = (s.title || s.name || '').toLowerCase()
    return text.includes(title) || (s.keywords || []).some((kw) => text.includes(kw.toLowerCase()))
  })
  if (matchedService) {
    return (
      `${matchedService.title}: ${matchedService.description} ` +
      `Required documents: ${matchedService.required_documents} ` +
      `Fee: ${matchedService.fee}. (Please verify exact requirements against official portals.)`
    )
  }

  return (
    "I'm not sure about that yet because I'm a rule-based demo assistant. " +
    'Please use the enquiry form above or tap the WhatsApp button below for human assistance.'
  )
}

export default function Chatbot({ replyProvider = defaultRuleBasedReply }) {
  const [input, setInput] = useState('')
  const [faqs, setFaqs] = useState([])
  const [services, setServices] = useState([])
  const [messages, setMessages] = useState([{ from: 'bot', text: GREETING }])
  const listRef = useRef(null)

  useEffect(() => {
    listFaqs().then(setFaqs)
    listServices({ includeInactive: false }).then(setServices)
  }, [])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages])

  async function send(text) {
    const value = (text ?? input).trim()
    if (!value) return
    setMessages((m) => [...m, { from: 'user', text: value }])
    setInput('')

    const reply = await replyProvider(value, faqs, services)
    setTimeout(() => {
      setMessages((m) => [...m, { from: 'bot', text: reply }])
    }, 250)
  }

  function handleSubmit(e) {
    e.preventDefault()
    send()
  }

  return (
    <section className="section" id="faq">
      <div className="container narrow">
        <div className="section-head">
          <h2>Frequently asked questions</h2>
          <p>
            Rule-based demo assistant — answers from our FAQ knowledge base (not live AI).
          </p>
        </div>

        <div className="chatbot">
          <div className="faq-quicklinks">
            {faqs.slice(0, 5).map((f) => (
              <button
                key={f.id || f.question}
                className="chip"
                onClick={() => send(f.question)}
                type="button"
              >
                {f.question}
              </button>
            ))}
          </div>

          <div className="chat-window" ref={listRef}>
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.from}`}>
                <span className="bubble-icon">
                  {m.from === 'bot' ? <Bot size={16} /> : <User size={16} />}
                </span>
                <span className="bubble-text">{m.text}</span>
              </div>
            ))}
          </div>

          <form className="chat-input" onSubmit={handleSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a service, documents, or pricing…"
              aria-label="Ask a question"
            />
            <button type="submit" className="btn btn-primary" aria-label="Send">
              <Send size={16} />
            </button>
          </form>

          <div style={{ marginTop: '0.75rem', textAlign: 'right' }}>
            <a
              className="btn-link primary"
              href={whatsAppUrl(`Hello ${SITE.name}, I need human assistance with a service.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={15} /> Need human help? Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
