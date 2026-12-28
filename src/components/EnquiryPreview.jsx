import { X, Trash2, Inbox } from 'lucide-react'

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return ''
  }
}

export default function EnquiryPreview({ enquiries, open, onClose, onClear }) {
  return (
    <>
      {open && <div className="drawer-backdrop" onClick={onClose} />}
      <aside
        className={`drawer ${open ? 'drawer-open' : ''}`}
        aria-hidden={!open}
        aria-label="Saved enquiries (this browser only)"
      >
        <div className="drawer-head">
          <h3><Inbox size={18} /> Saved enquiries</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close panel">
            <X size={20} />
          </button>
        </div>

        <p className="drawer-note">
          Stored only in <strong>this browser</strong> (localStorage). Not shared,
          secure or backed up. Clear it before using a shared device.
        </p>

        <div className="drawer-body">
          {enquiries.length === 0 ? (
            <p className="drawer-empty">No enquiries saved yet.</p>
          ) : (
            enquiries.map((e) => (
              <div key={e.id} className="enquiry-item">
                <div className="enquiry-item-top">
                  <strong>{e.name}</strong>
                  <span className="enquiry-date">{formatDate(e.createdAt)}</span>
                </div>
                <div className="enquiry-service">{e.service}</div>
                <div className="enquiry-contact">{e.contact}</div>
                {e.message && <p className="enquiry-msg">{e.message}</p>}
              </div>
            ))
          )}
        </div>

        {enquiries.length > 0 && (
          <div className="drawer-foot">
            <button className="btn btn-danger" onClick={onClear}>
              <Trash2 size={16} /> Clear all
            </button>
          </div>
        )}
      </aside>
    </>
  )
}
