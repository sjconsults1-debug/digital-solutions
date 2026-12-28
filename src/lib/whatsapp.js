import { WHATSAPP_NUMBER, SITE } from '../config.js'

// Build a WhatsApp click-to-chat URL. No paid Business API is used.
export function whatsAppUrl(text) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`
}

// Prefilled message opened after a public enquiry is submitted.
export function enquiryWhatsApp({ name, phone, service, message }) {
  const lines = [
    `Hello ${SITE.name}, I'd like help with a service.`,
    '',
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Service: ${service}`,
  ]
  if (message && message.trim()) {
    lines.push('', `Details: ${message.trim()}`)
  }
  return whatsAppUrl(lines.join('\n'))
}

// Message an existing customer from the admin dashboard.
export function customerWhatsApp({ name, phone, service }) {
  const line = service
    ? `Hello ${name}, regarding your ${service} enquiry with ${SITE.name} — `
    : `Hello ${name}, this is ${SITE.name} regarding your enquiry — `
  return whatsAppUrl(line)
}
