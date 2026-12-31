import { Inbox, Sparkles, PhoneCall, Clock, CheckCircle2, XCircle, ClipboardList } from 'lucide-react'
import { ORDER_STATUSES } from '../../lib/ordersService.js'

export default function OverviewPanel({ enquiries, orders = [], loading, onGoToEnquiries, onGoToOrders }) {
  const counts = {
    total: enquiries.length,
    New: 0,
    Contacted: 0,
    'In Progress': 0,
    Completed: 0,
    Rejected: 0,
  }
  for (const e of enquiries) {
    if (counts[e.status] !== undefined) counts[e.status] += 1
  }

  const orderCounts = { total: orders.length }
  for (const st of ORDER_STATUSES) orderCounts[st] = 0
  for (const o of orders) {
    if (orderCounts[o.status] !== undefined) orderCounts[o.status] += 1
  }

  const stats = [
    { label: 'Total enquiries', value: counts.total, icon: Inbox, tone: 'blue' },
    { label: 'New', value: counts.New, icon: Sparkles, tone: 'indigo' },
    { label: 'Contacted', value: counts.Contacted, icon: PhoneCall, tone: 'sky' },
    { label: 'In Progress', value: counts['In Progress'], icon: Clock, tone: 'amber' },
    { label: 'Completed', value: counts.Completed, icon: CheckCircle2, tone: 'green' },
    { label: 'Rejected', value: counts.Rejected, icon: XCircle, tone: 'red' },
    { label: 'Total orders', value: orderCounts.total, icon: ClipboardList, tone: 'blue' },
  ]

  const recent = enquiries.slice(0, 6)
  const recentOrders = orders.slice(0, 6)

  const topServices = Object.entries(
    enquiries.reduce((acc, e) => {
      const key = e.service || 'Unspecified'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  return (
    <div className="admin-panel">
      <div className="admin-panel-head">
        <h2>Dashboard overview</h2>
        <p>Live summary of customer enquiries, service orders and workflow status.</p>
      </div>

      {loading ? (
        <p className="admin-empty">Loading overview…</p>
      ) : (
        <>
          <div className="stat-grid">
            {stats.map((s) => {
              const Icon = s.icon
              return (
                <div key={s.label} className={`stat-card stat-${s.tone}`}>
                  <div className="stat-icon">
                    <Icon size={18} />
                  </div>
                  <div className="stat-body">
                    <span className="stat-value">{s.value}</span>
                    <span className="stat-label">{s.label}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="admin-card" style={{ marginTop: '1.25rem' }}>
            <div className="admin-card-head">
              <h3>Orders by status</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onGoToOrders}>
                Manage orders
              </button>
            </div>
            <div className="order-status-list" style={{ marginTop: 0 }}>
              {ORDER_STATUSES.map((st) => (
                <span key={st} className="order-status-chip">
                  {st} <span>{orderCounts[st]}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="admin-card" style={{ marginTop: '1.25rem' }}>
            <div className="admin-card-head">
              <h3>Recent orders</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onGoToOrders}>
                View all
              </button>
            </div>
            {recentOrders.length === 0 ? (
              <p className="admin-empty">No service orders yet. Convert an enquiry to create one.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Customer</th>
                      <th>Service</th>
                      <th>Latest status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((o) => (
                      <tr key={o.id}>
                        <td className="order-ref">{o.order_reference}</td>
                        <td>{o.customer_name}</td>
                        <td>{o.service_name}</td>
                        <td>
                          <span className={`status-badge status-${o.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {o.status}
                          </span>
                        </td>
                        <td>{new Date(o.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="admin-card" style={{ marginTop: '1.25rem' }}>
            <div className="admin-card-head">
              <h3>Recent enquiries</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onGoToEnquiries}
              >
                View all
              </button>
            </div>

            {recent.length === 0 ? (
              <p className="admin-empty">No enquiries yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((e) => (
                      <tr key={e.id}>
                        <td>{e.name}</td>
                        <td>{e.phone}</td>
                        <td>{e.service}</td>
                        <td>
                          <span className={`status-badge status-${e.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {e.status}
                          </span>
                        </td>
                        <td>{new Date(e.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="admin-card" style={{ marginTop: '1.25rem' }}>
            <div className="admin-card-head">
              <h3>Most requested services</h3>
            </div>
            {topServices.length === 0 ? (
              <p className="admin-empty">No enquiry data yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Enquiries</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topServices.map(([name, count]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td><strong>{count}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
