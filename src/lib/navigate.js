// Minimal client-side router supporting all Smart Digital Solutions pages.
// Vite serves index.html for all routes so deep links & refreshes work.

export function navigate(path) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path)
  }
  window.scrollTo({ top: 0, behavior: 'auto' })
  window.dispatchEvent(new PopStateEvent('popstate'))
}

export function currentRoute() {
  const p = window.location.pathname
  if (p === '/' || p === '') return 'home'
  if (p.startsWith('/admin')) return 'admin'
  if (p === '/about') return 'about'
  if (p === '/services') return 'services'
  if (p === '/track') return 'track'
  if (p === '/track-order') return 'track-order'
  if (p === '/my-account') return 'account'
  if (p === '/contact') return 'contact'
  if (p === '/faq') return 'faq'
  if (p === '/privacy') return 'privacy'
  if (p === '/terms') return 'terms'
  return 'notfound'
}
