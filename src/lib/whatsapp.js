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

// Pre-filled WhatsApp status update for a service order. Click-to-chat only:
// the admin must press Send in WhatsApp; delivery is never claimed automatically.
export function orderStatusWhatsApp({ reference, customerName, service, status, pendingRequirements, publicMessage }) {
  const lines = [
    `Hello ${SITE.name},`,
    '',
    `Order status update for ${customerName || 'customer'}.`,
    '',
    `Order Reference: ${reference}`,
    `Service: ${service}`,
    `Status: ${status}`,
  ]
  if (status === 'Documents Required' && pendingRequirements) {
    lines.push('', `Pending requirements: ${pendingRequirements}`)
  }
  if (publicMessage) {
    lines.push('', `Update: ${publicMessage}`)
  }
  lines.push('', `Please contact me regarding this order. WhatsApp: ${SITE.phoneDisplay}`)
  return whatsAppUrl(lines.join('\n'))
}

// Pre-filled WhatsApp enquiry from a service's Required Documents section.
// Carries only the service name — no checklist ticks or document details are
// collected or sent through the public website.
export function serviceDocumentsWhatsApp({ serviceName }) {
  const lines = [
    `Hello ${SITE.name},`,
    '',
    `I would like help with: ${serviceName}`,
    '',
    'I have seen the indicative Required Documents checklist on your website. Please confirm the current documents required for my case.',
  ]
  return whatsAppUrl(lines.join('\n'))
}

// Message an existing customer from the admin dashboard.
export function customerWhatsApp({ name, phone, service }) {
  const line = service
    ? `Hello ${name}, regarding your ${service} enquiry with ${SITE.name} — `
    : `Hello ${name}, this is ${SITE.name} regarding your enquiry — `
  return whatsAppUrl(line)
}
