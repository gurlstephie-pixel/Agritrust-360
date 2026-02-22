// agriconnect/src/pages/farmer/BidsReceived.jsx
import { useAuth } from '../../hooks/useAuth.js'
import { useListings } from '../../hooks/useListings.js'
import { useBids } from '../../hooks/useBids.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR } from '../../lib/utils.js'

export default function BidsReceived() {
  const { user } = useAuth()
  const { listings } = useListings()
  const { bids } = useBids()

  const myListings = listings.filter(l => l.farmerId === user.id)

  const myBids = bids
    .filter(b => myListings.some(l => l.id === b.listingId))
    .sort((a, b) => b.amount - a.amount)

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">Bids Received</div>
          <div className="section-sub">
            {myBids.length} total bids on your listings
          </div>
        </div>
      </div>

      {myBids.length === 0 ? (
        <EmptyState
          icon="🔨"
          title="No bids yet"
          description="Bids will appear here once traders discover your listings."
        />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Trader</th>
                <th>Bid Amount</th>
                <th>Quantity</th>
                <th>Est. Total</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {myBids.map(b => {
                const l = myListings.find(li => li.id === b.listingId)
                const qty = parseInt(l?.quantity || 0)

                return (
                  <tr key={b.id}>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                        {l?.image && (
                          <img
                            src={l.image}
                            alt={l.crop}
                            style={{ width:36, height:36, borderRadius:8, objectFit:'cover' }}
                          />
                        )}
                        <div>
                          <div style={{ fontWeight:600 }}>{l?.crop}</div>
                          <div style={{ fontSize:12, color:'var(--muted)' }}>
                            {l?.quantity} {l?.unit}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>{b.traderName}</td>

                    <td>
                      <span style={{
                        fontFamily:"'Syne',sans-serif",
                        fontWeight:800,
                        color:'var(--primary)',
                        fontSize:18
                      }}>
                        {formatINR(b.amount)}
                      </span>
                      <span style={{ fontSize:12, color:'var(--muted)' }}>
                        /{l?.unit}
                      </span>
                    </td>

                    <td style={{ color:'var(--muted)' }}>
                      {l?.quantity} {l?.unit}
                    </td>

                    <td style={{ fontWeight:600 }}>
                      {formatINR(b.amount * qty)}
                    </td>

                    <td style={{ color:'var(--muted)', fontSize:13 }}>
                      {b.time}
                    </td>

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