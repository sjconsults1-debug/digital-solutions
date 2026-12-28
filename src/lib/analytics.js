// ---------------------------------------------------------------------------
// Lightweight Google Analytics 4 helper.
// Enabled ONLY when VITE_GA_MEASUREMENT_ID is configured in the environment.
// PRIVACY RULE: Never pass customer names, mobile numbers, email addresses,
// Aadhaar details, or message contents to analytics events.
// ---------------------------------------------------------------------------

const MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID
let initialized = false

export const isAnalyticsEnabled = Boolean(MEASUREMENT_ID)

export function initAnalytics() {
  if (!MEASUREMENT_ID || initialized || typeof window === 'undefined') return
  initialized = true

  window.dataLayer = window.dataLayer || []
  window.gtag = function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', MEASUREMENT_ID, {
    send_page_view: false, // SPA page views are sent explicitly on route change
    anonymize_ip: true,
  })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`
  document.head.appendChild(script)
}

export function trackPageView(pagePath, pageTitle) {
  if (!initialized || typeof window.gtag !== 'function') return
  window.gtag('event', 'page_view', {
    page_path: pagePath,
    page_title: pageTitle,
  })
}

export function trackEvent(eventName, params = {}) {
  if (!initialized || typeof window.gtag !== 'function') return
  window.gtag('event', eventName, params)
}
