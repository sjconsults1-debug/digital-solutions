// ---------------------------------------------------------------------------
// Site configuration
// ---------------------------------------------------------------------------
// WhatsApp click-to-chat number, international format, digits only.
// Business number supplied for Smart Digital Solutions (Kambipura, Bengaluru).
export const WHATSAPP_NUMBER = '917411299974'

// Public business contact email. Overridable via VITE_BUSINESS_EMAIL (public,
// non-secret value); defaults to the business Gmail address.
export const DEFAULT_BUSINESS_EMAIL = 'syedenterprises758@gmail.com'
export const BUSINESS_EMAIL = (import.meta.env.VITE_BUSINESS_EMAIL || '').trim() || DEFAULT_BUSINESS_EMAIL

// Tagline / contact details shown across the site.
export const SITE = {
  name: 'Smart Digital Solutions',
  tagline: 'Online application & digital documentation assistance',
  email: BUSINESS_EMAIL,
  phoneDisplay: '+91 74112 99974',
  location: 'Kambipura, Bengaluru, Karnataka, India',
  language: 'English',
}
