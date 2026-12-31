import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import Hero from './components/Hero.jsx'
import HowItWorks from './components/HowItWorks.jsx'
import Services from './components/Services.jsx'
import EnquiryForm from './components/EnquiryForm.jsx'
import Chatbot from './components/Chatbot.jsx'
import FloatingWhatsApp from './components/FloatingWhatsApp.jsx'
import BackToTop from './components/BackToTop.jsx'
import Footer from './components/Footer.jsx'
import DemoAdminDashboard from './components/admin/DemoAdminDashboard.jsx'
import AdminLogin from './components/admin/AdminLogin.jsx'
import AdminDashboard from './components/admin/AdminDashboard.jsx'
import { AuthProvider, useAuth } from './lib/AuthContext.jsx'
import { isSupabaseConfigured } from './lib/supabaseClient.js'
import AboutPage from './pages/AboutPage.jsx'
import ContactPage from './pages/ContactPage.jsx'
import FaqPage from './pages/FaqPage.jsx'
import PrivacyPage from './pages/PrivacyPage.jsx'
import TermsPage from './pages/TermsPage.jsx'
import TrackPage from './pages/TrackPage.jsx'
import TrackOrderPage from './pages/TrackOrderPage.jsx'
import MyAccountPage from './pages/MyAccountPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import { currentRoute } from './lib/navigate.js'
import { initAnalytics, trackPageView } from './lib/analytics.js'

const PAGE_TITLES = {
  home: 'Smart Digital Solutions — Digital Services & Documentation Assistance',
  about: 'About Us — Smart Digital Solutions',
  services: 'Services — Smart Digital Solutions',
  track: 'Track Application — Smart Digital Solutions',
  'track-order': 'Track Service Order — Smart Digital Solutions',
  contact: 'Contact Us — Smart Digital Solutions',
  faq: 'FAQ — Smart Digital Solutions',
  privacy: 'Privacy Policy — Smart Digital Solutions',
  terms: 'Terms & Conditions — Smart Digital Solutions',
  admin: 'Admin Dashboard (DEMO MODE) — Smart Digital Solutions',
  notfound: 'Page Not Found — Smart Digital Solutions',
}

const PAGE_DESCRIPTIONS = {
  home: 'Online digital services and documentation assistance in Kambipura, Bengaluru, Karnataka, India.',
  about: 'Learn about Smart Digital Solutions, our local assistance approach, and private service disclaimer.',
  services: 'Browse digital services with document checklists, eligibility guidance, and enquiry links.',
  track: 'Track the progress of your Smart Digital Solutions service request using your tracking ID.',
  'track-order': 'Check your Smart Digital Solutions service order status using your order reference and verification code.',
  account: 'Customer account and secure document management portal for Smart Digital Solutions.',
  contact: 'Call, WhatsApp (+91 74112 99974), or submit an enquiry to Smart Digital Solutions.',
  faq: 'Frequently asked questions about our services, pricing, privacy, and demo assistant.',
  privacy: 'Privacy policy and local demo-mode data handling notice for Smart Digital Solutions.',
  terms: 'Terms and conditions for using the Smart Digital Solutions website.',
  admin: 'Demo-mode admin dashboard preview (no live authentication enabled).',
}

function AdminGate() {
  const { session, isAdmin, authLoading, profileLoading } = useAuth()

  if (authLoading || (session && profileLoading)) {
    return (
      <div className="admin-auth-page">
        <div className="admin-auth-card">
          <p className="admin-empty">Checking session…</p>
        </div>
      </div>
    )
  }

  if (session && isAdmin) {
    return <AdminDashboard />
  }

  return <AdminLogin />
}

export default function App() {
  const [route, setRoute] = useState(currentRoute)

  useEffect(() => {
    const onPop = () => setRoute(currentRoute())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    initAnalytics()
  }, [])

  useEffect(() => {
    const title = PAGE_TITLES[route] || PAGE_TITLES.home
    document.title = title
    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', PAGE_DESCRIPTIONS[route] || PAGE_DESCRIPTIONS.home)

    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', `https://digital-solutions-gilt-rho.vercel.app${window.location.pathname}`)

    trackPageView(window.location.pathname, title)
  }, [route])

  if (route === 'admin') {
    if (isSupabaseConfigured) {
      return (
        <AuthProvider>
          <AdminGate />
        </AuthProvider>
      )
    }
    if (import.meta.env.DEV) {
      return <DemoAdminDashboard />
    }
    return (
      <>
        <Header currentRoute="home" />
        <main>
          <section className="section">
            <div className="container narrow">
              <div className="page-card" style={{ textAlign: 'center' }}>
                <h1>Admin Area Unavailable</h1>
                <p>
                  The demo admin dashboard is disabled in this public production build.
                  Protected administrator access will be enabled once the backend database
                  and authentication are configured.
                </p>
                <a className="btn btn-primary" href="/">
                  Return to Homepage
                </a>
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </>
    )
  }

  return (
    <>
      <Header currentRoute={route} />
      <main>
        {route === 'home' && (
          <>
            <Hero />
            <Services />
            <HowItWorks />
            <EnquiryForm />
            <Chatbot />
          </>
        )}
        {route === 'about' && <AboutPage />}
        {route === 'services' && <Services standalone />}
        {route === 'track' && <TrackPage />}
        {route === 'track-order' && <TrackOrderPage />}
        {route === 'account' && <MyAccountPage />}
        {route === 'contact' && <ContactPage />}
        {route === 'faq' && <FaqPage />}
        {route === 'privacy' && <PrivacyPage />}
        {route === 'terms' && <TermsPage />}
        {route === 'notfound' && <NotFoundPage />}
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  )
}
