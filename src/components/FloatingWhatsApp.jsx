import { MessageCircle } from 'lucide-react'
import { SITE } from '../config.js'
import { whatsAppUrl } from '../lib/whatsapp.js'
import { trackEvent } from '../lib/analytics.js'

export default function FloatingWhatsApp() {
  const href = whatsAppUrl(
    `Hello ${SITE.name}, I would like help with a digital service.`,
  )

  return (
    <a
      className="floating-wa"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${SITE.name} on WhatsApp (${SITE.phoneDisplay})`}
      title={`WhatsApp: ${SITE.phoneDisplay}`}
      onClick={() => trackEvent('whatsapp_click', { location: 'floating_button' })}
    >
      <MessageCircle size={24} />
      <span className="floating-wa-label">WhatsApp</span>
    </a>
  )
}
