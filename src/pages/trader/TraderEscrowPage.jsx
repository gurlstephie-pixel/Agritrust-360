import { useMemo } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { useEscrow } from '../../hooks/useEscrow.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR, formatDate } from '../../lib/utils.js'

export default function TraderEscrowPage() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const userId = user?.id
  const { escrows, loading, error } = useEscrow({ userId, role: 'trader' })

  const rows = isDemoUser
    ? (userTransactions || []).map(t => ({
      id: t.id,
      total_amount: Number(t.total_amount || t.amount || 0),
      upfront_amount: Number((t.total_amount || t.amount || 0) * 0.1),
      status: t.status || 'completed',
      created_at: t.created_at || t.createdAt,
      listing: { crop: t.crop || t.listing_crop || 'Produce' },
      farmer: { name: t.farmer_name || t.farmerName || 'Farmer' },
    }))
    : escrows

  const summary = useMemo(() => rows.reduce((acc, row) => {
    const total = Number(row.total_amount || 0)
    const upfront = Number(row.upfront_amount || 0)
    acc.total += total
    acc.upfront += upfront
    if (row.status === 'completed') acc.completed += 1
    if (row.status === 'disputed') acc.disputed += 1
    return acc
  }, { total: 0, upfront: 0, completed: 0, disputed: 0 }), [rows])

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800, color: 'var(--dark)' }}>Escrow Payments</h2>
        <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>Live escrow transactions and payment progress.</p>
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="card card-p"><div style={{ fontSize: 12, color: 'var(--muted)' }}>Total Escrow</div><div style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800 }}>{formatINR(summary.total)}</div></div>
        <div className="card card-p"><div style={{ fontSize: 12, color: 'var(--muted)' }}>Upfront Paid</div><div style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800 }}>{formatINR(summary.upfront)}</div></div>
        <div className="card card-p"><div style={{ fontSize: 12, color: 'var(--muted)' }}>Completed</div><div style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800 }}>{summary.completed}</div></div>
        <div className="card card-p"><div style={{ fontSize: 12, color: 'var(--muted)' }}>Disputed</div><div style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800 }}>{summary.disputed}</div></div>
      </div>

      {error && <div style={{ marginBottom: 14, color: '#b91c1c', fontSize: 13 }}>{error}</div>}

      {loading && !isDemoUser ? (
        <div style={{ color: 'var(--muted)' }}>Loading escrow records...</div>
      ) : rows.length === 0 ? (
        <div className="card card-p">
          <EmptyState icon="🔒" title="No escrow records yet" description="Escrow records appear here when your winning bids are accepted." />
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Crop</th>
                <th>Total</th>
                <th>10% Upfront</th>
                <th>90% Remaining</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const total = Number(row.total_amount || 0)
                const upfront = Number(row.upfront_amount || 0)
                return (
                  <tr key={row.id}>
                    <td>{row.listing?.crop || row.listing?.crop_name || 'Produce'}</td>
                    <td>{formatINR(total)}</td>
                    <td>{formatINR(upfront)}</td>
                    <td>{formatINR(total - upfront)}</td>
                    <td><span className="badge badge-blue" style={{ textTransform: 'capitalize' }}>{row.status}</span></td>
                    <td>{formatDate(row.created_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
