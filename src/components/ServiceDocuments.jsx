import { useEffect, useMemo, useState } from 'react'
import { FileText, Info, MessageCircle, CheckCircle2 } from 'lucide-react'
import {
  ALL_INDIA,
  APPLICANT_CATEGORIES,
  DOCUMENT_DISCLAIMER,
  INDIAN_STATES_AND_UTS,
  documentsForService,
  fetchPublicServiceDocuments,
  filterDocuments,
  splitMandatoryOptional,
} from '../lib/serviceDocumentsService.js'
import { serviceDocumentsWhatsApp } from '../lib/whatsapp.js'

function DocumentRow({ doc, checked, onToggle }) {
  return (
    <li className="doc-item">
      <label className="doc-item-main">
        <input
          type="checkbox"
          checked={checked}
          onChange={() => onToggle(doc.id)}
          aria-label={`I have ${doc.document_name}`}
        />
        <span className="doc-item-text">
          <strong>{doc.document_name}</strong>
          {doc.description && <span className="doc-item-desc">{doc.description}</span>}
          <span className="doc-item-meta">
            {doc.is_mandatory === false ? (
              <span className="doc-badge doc-badge-optional">Optional</span>
            ) : (
              <span className="doc-badge doc-badge-mandatory">Mandatory</span>
            )}
            {doc.applicable_state && doc.applicable_state !== ALL_INDIA && (
              <span className="doc-badge doc-badge-neutral">{doc.applicable_state} only</span>
            )}
            {doc.applicant_category === 'adult' && (
              <span className="doc-badge doc-badge-neutral">Adults</span>
            )}
            {doc.applicant_category === 'minor' && (
              <span className="doc-badge doc-badge-neutral">Minors</span>
            )}
            {doc.last_reviewed_on && (
              <span className="doc-badge doc-badge-neutral">
                Last reviewed {doc.last_reviewed_on}
              </span>
            )}
          </span>
        </span>
      </label>
    </li>
  )
}

function DocumentGroup({ title, docs, checkedIds, onToggle }) {
  if (docs.length === 0) return null
  return (
    <div className="doc-group">
      <h4>{title}</h4>
      <ol className="doc-list">
        {docs.map((doc) => (
          <DocumentRow
            key={doc.id}
            doc={doc}
            checked={checkedIds.has(doc.id)}
            onToggle={onToggle}
          />
        ))}
      </ol>
    </div>
  )
}

// Customer-facing indicative checklist for one service. Data is
// admin-configured (never invented in code); ticking a box is a private,
// browser-only preparation aid — nothing is collected, stored or sent.
export default function ServiceDocuments({ service }) {
  const serviceName = service?.title || service?.name || ''
  const [allDocs, setAllDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [stateFilter, setStateFilter] = useState(ALL_INDIA)
  const [applicantFilter, setApplicantFilter] = useState('all')
  const [checkedIds, setCheckedIds] = useState(() => new Set())

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setCheckedIds(new Set())
    fetchPublicServiceDocuments()
      .then((docs) => {
        if (mounted) {
          setAllDocs(docs)
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) {
          setAllDocs([])
          setLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [serviceName])

  const serviceDocs = useMemo(
    () => documentsForService(allDocs, service),
    [allDocs, service],
  )

  const visible = useMemo(
    () =>
      filterDocuments(serviceDocs, {
        state: stateFilter,
        applicantCategory: applicantFilter,
      }),
    [serviceDocs, stateFilter, applicantFilter],
  )

  const { mandatory, optional } = useMemo(() => splitMandatoryOptional(visible), [visible])

  function toggleChecked(id) {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const checkedMandatory = mandatory.filter((d) => checkedIds.has(d.id)).length

  return (
    <section className="service-documents" aria-labelledby="required-documents-heading">
      <h4 id="required-documents-heading" className="doc-section-title">
        <FileText size={17} /> Required Documents
      </h4>

      {loading ? (
        <p className="cell-sub">Loading documents checklist…</p>
      ) : serviceDocs.length === 0 ? (
        <p className="doc-empty">
          No checklist has been published for this service yet. Please message us on
          WhatsApp before you apply, so we can confirm the current documents needed
          for your case.
        </p>
      ) : (
        <>
          <div className="doc-filters">
            <div className="field">
              <label htmlFor="doc-state">Your state</label>
              <select
                id="doc-state"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
              >
                <option value={ALL_INDIA}>All India (any state)</option>
                {INDIAN_STATES_AND_UTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="doc-applicant">Applicant</label>
              <select
                id="doc-applicant"
                value={applicantFilter}
                onChange={(e) => setApplicantFilter(e.target.value)}
              >
                {APPLICANT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <p className="doc-empty">
              No listed documents for this state/applicant combination yet. Documents
              for other states or applicants may still apply — please confirm with us
              on WhatsApp.
            </p>
          ) : (
            <>
              <DocumentGroup
                title="Mandatory documents"
                docs={mandatory}
                checkedIds={checkedIds}
                onToggle={toggleChecked}
              />
              <DocumentGroup
                title="Optional documents (if applicable)"
                docs={optional}
                checkedIds={checkedIds}
                onToggle={toggleChecked}
              />
              <p className="doc-progress" role="status">
                <CheckCircle2 size={14} /> {checkedMandatory} of {mandatory.length} mandatory
                documents ticked. Ticking is only for your preparation on this device —
                nothing is sent to us or stored.
              </p>
            </>
          )}
        </>
      )}

      <p className="doc-disclaimer">
        <Info size={15} /> <span>{DOCUMENT_DISCLAIMER}</span>
      </p>

      <div className="doc-actions">
        <a
          className="btn btn-primary btn-sm"
          href={serviceDocumentsWhatsApp({ serviceName })}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle size={15} /> Enquire on WhatsApp for {serviceName}
        </a>
      </div>
    </section>
  )
}
