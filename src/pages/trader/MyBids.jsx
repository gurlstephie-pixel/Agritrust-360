// agriconnect/src/pages/trader/MyBids.jsx
import { useAuth } from '../../hooks/useAuth.js'
import { useBids } from '../../hooks/useBids.js'
import { useListings } from '../../hooks/useListings.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR } from '../../lib/utils.js'

export default function MyBids() {
  const { user } = useAuth()
  const { bids } = useBids()
  const { listings } = useListings()

  const myBids = bids.filter(b => b.traderId === user.id)
    .sort((a, b) => b.amount - a.amount)

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">My Bids</div>
          <div className="section-sub">{myBids.length} bids placed</div>
        </div>
      </div>

      {myBids.length === 0 ? (
        <EmptyState icon="🔨" title="No bids placed yet"
          description="Browse listings and place your first bid." />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>Product</th><th>Farmer</th><th>Qty</th><th>My Bid</th><th>Current Best</th><th>Est. Total</th><th>Status</th></tr>
            </thead>
            <tbody>
              {myBids.map(b => {
                const l = listings.find(li => li.id === b.listingId)
                const qty = parseInt(l?.quantity || 0)
                return (
                  <tr key={b.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        {l?.image && <img src={l.image} alt={l.crop} style={{ width:36, height:36, borderRadius:8, objectFit:'cover' }} />}
                        <div>
                          <div style={{ fontWeight:600 }}>{l?.crop || '—'}</div>
                          <div style={{ fontSize:11, color:'var(--muted)' }}>{l?.location}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ color:'var(--muted)' }}>{l?.farmerName}</td>
                    <td style={{ color:'var(--muted)' }}>{l?.quantity} {l?.unit}</td>
                    <td>
                      <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--secondary)', fontSize:16 }}>
                        {formatINR(b.amount)}
                      </span>
                      <span style={{ fontSize:11, color:'var(--muted)' }}>/{l?.unit}</span>
                    </td>
                    <td>
                      <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:16 }}>
                        {formatINR(l?.currentBid || l?.pricePerUnit)}
                      </span>
                    </td>
                    <td style={{ fontWeight:600 }}>{formatINR(b.amount * qty)}</td>
                    <td>
                      <span className={`badge ${b.status === 'leading' ? 'badge-green' : 'badge-red'}`}>
                        {b.status === 'leading' ? '🥇 Leading' : '↓ Outbid'}
                      </span>
                    </td>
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