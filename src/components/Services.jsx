import { useEffect, useMemo, useState } from 'react'
import { Search, ChevronRight, ArrowUpRight, Info, Sparkles } from 'lucide-react'
import { listServices, serviceCategories } from '../services/servicesService.js'
import { navigate } from '../lib/navigate.js'
import { trackEvent } from '../lib/analytics.js'

const POPULAR_IDS = ['aadhaar-update', 'pan-apply', 'passport', 'gst-reg', 'scholarships']

export default function Services({ standalone = false }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState('all')
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detail, setDetail] = useState(null)
  const [showAll, setShowAll] = useState(standalone)

  useEffect(() => {
    let mounted = true
    listServices({ includeInactive: false })
      .then((data) => {
        if (mounted) {
          setList(data)
          setError('')
          setLoading(false)
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err?.message || 'Could not load services right now. Please try again later.')
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const popular = useMemo(() => {
    const byId = list.filter((s) => POPULAR_IDS.includes(s.id))
    return byId.length > 0 ? byId : list.slice(0, 5)
  }, [list])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return list.filter((s) => {
      const inCategory = active === 'all' || s.category === active
      if (!inCategory) return false
      if (!q) return true
      const haystack = [s.title, s.description, ...(s.keywords || [])]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [query, active, list])

  function enquireFor(serviceTitle) {
    setDetail(null)
    if (standalone) {
      navigate('/contact')
    } else {
      const el = document.getElementById('enquiry')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
    window.dispatchEvent(new CustomEvent('sds:select-service', { detail: serviceTitle }))
  }

  return (
    <section className="section" id="services">
      <div className="container">
        <div className="section-head">
          {standalone && <span className="eyebrow">Services Catalogue</span>}
          <h2>Services we help with</h2>
          <p>Search by name or keyword, view details, or start an enquiry directly.</p>
        </div>

        <div className="search-bar">
          <Search size={18} className="search-icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services — e.g. Aadhaar, GST, scholarship…"
            aria-label="Search services"
          />
        </div>

        {!loading && popular.length > 0 && !query.trim() && (
          <div className="popular-row" aria-label="Popular services">
            <span className="popular-label">
              <Sparkles size={14} /> Popular:
            </span>
            {popular.map((p) => (
              <button
                key={p.id}
                type="button"
                className="popular-pill"
                onClick={() => enquireFor(p.title)}
              >
                {p.title}
              </button>
            ))}
          </div>
        )}

        <div className="chips" role="tablist" aria-label="Service categories">
          <button
            type="button"
            className={`chip ${active === 'all' ? 'chip-active' : ''}`}
            onClick={() => setActive('all')}
            role="tab"
            aria-selected={active === 'all'}
          >
            All
          </button>
          {serviceCategories.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`chip ${active === c.id ? 'chip-active' : ''}`}
              onClick={() => setActive(c.id)}
              role="tab"
              aria-selected={active === c.id}
            >
              {c.name}
            </button>
          ))}
        </div>

        {error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : loading ? (
          <p className="empty">Loading services…</p>
        ) : filtered.length === 0 ? (
          <p className="empty">No services match “{query}”. Try a different keyword.</p>
        ) : (
          <>
            <div className="service-grid">
              {(showAll || standalone || query.trim() || active !== 'all'
                ? filtered
                : filtered.slice(0, 6)
              ).map((s) => {
                const cat = serviceCategories.find((c) => c.id === s.category)
                return (
                  <div key={s.id} className="service-card">
                    <div className="service-card-head">
                      <span className="service-cat">{cat ? cat.name : ''}</span>
                      <ArrowUpRight size={18} className="service-arrow" />
                    </div>
                    <h3>{s.title}</h3>
                    <p>{s.description}</p>
                    <div className="service-meta">
                      <span>Fee: <strong>{s.fee}</strong></span>
                    </div>
                    <div className="service-card-actions">
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => {
                          setDetail(s)
                          trackEvent('service_detail_view', {
                            service_category: s.category,
                            service_title: s.title,
                          })
                        }}
                      >
                        <Info size={14} /> Details
                      </button>
                      <button
                        type="button"
                        className="btn-link primary"
                        onClick={() => enquireFor(s.title)}
                      >
                        Enquire <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            {!standalone && !query.trim() && active === 'all' && filtered.length > 6 && (
              <div style={{ textAlign: 'center', marginTop: '1.25rem' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowAll((v) => !v)}
                >
                  {showAll ? 'Show fewer services' : `View all ${filtered.length} services`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {detail && (
        <div className="admin-modal-backdrop" onClick={() => setDetail(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-head">
              <h3>{detail.title}</h3>
              <button type="button" className="icon-btn" onClick={() => setDetail(null)}>
                ×
              </button>
            </div>
            <p>{detail.description}</p>
            <dl className="detail-list">
              <div>
                <dt>Required docs</dt>
                <dd>{detail.required_documents}</dd>
              </div>
              <div>
                <dt>Eligibility</dt>
                <dd>{detail.eligibility}</dd>
              </div>
              <div>
                <dt>Processing time</dt>
                <dd>{detail.processing_time}</dd>
              </div>
              <div>
                <dt>Service fee</dt>
                <dd>{detail.fee}</dd>
              </div>
            </dl>
            <p className="form-info" style={{ marginTop: '1rem', marginBottom: 0 }}>
              <Info size={15} /> Information requires verification against official department
              guidelines before submission.
            </p>
            <div className="admin-modal-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => enquireFor(detail.title)}
              >
                Enquire for this service
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDetail(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
