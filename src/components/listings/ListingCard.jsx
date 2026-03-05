// Agritrust 360/src/components/listings/ListingCard.jsx
import { IconMapPin } from '../ui/Icons.jsx'
import { formatINR, listingStatusBadge } from '../../lib/utils.js'

const STATUS_LABEL = {
  active:    '🟢 Active',
  bidding:   '🔴 Live Bidding',
  upcoming:  '🔵 Upcoming',
  sold:      '✅ Sold',
  draft:     '📝 Draft',
  cancelled: '❌ Cancelled',
}

export default function ListingCard({ listing, onView, onBid, myBid, showBidButton = false }) {
  const { crop, location, quantity, unit, quality, currentBid, pricePerUnit,
          bidCount, status, image, certifications } = listing

  const price = currentBid || pricePerUnit
  const totalEst = price * parseInt(quantity || 0)

  return (
    <div className="listing-card anim-slideUp">
      {/* Image */}
      <div style={{ position:'relative' }}>
        <img src={image} alt={crop} className="listing-card-img"
          onError={e => { e.target.src='https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&q=80' }} />
        <span className={`badge ${listingStatusBadge(status)}`}
          style={{ position:'absolute', top:12, left:12 }}>
          {STATUS_LABEL[status] || status}
        </span>
        {myBid && (
          <span className="badge badge-green"
            style={{ position:'absolute', top:12, right:12 }}>
            My Bid: {formatINR(myBid.amount)}
          </span>
        )}
      </div>

      {/* Body */}
      <div style={{ padding:16 }}>
        <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:16, marginBottom:4 }}>{crop}</div>
        <div style={{ color:'var(--muted)', fontSize:13, marginBottom:10, display:'flex', alignItems:'center', gap:4 }}>
          <IconMapPin size={14} /> {location}
        </div>

        <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:12 }}>
          <span className="chip">📦 {quantity} {unit}</span>
          <span className="chip">⭐ {quality}</span>
          {certifications?.[0] && <span className="chip">🏆 {certifications[0]}</span>}
        </div>

        {/* Price row */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', padding:'10px 0', borderTop:'1px solid var(--border)', borderBottom:'1px solid var(--border)', marginBottom:12 }}>
          <div>
            <div style={{ fontSize:11, color:'var(--muted)' }}>
              {status === 'bidding' ? 'Current Bid' : 'Min. Price'}
            </div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:22 }}>
              {formatINR(price)}<span style={{ fontSize:12, fontWeight:400 }}>/{unit}</span>
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:11, color:'var(--muted)' }}>Est. Total</div>
            <div style={{ fontWeight:700, fontSize:14 }}>{formatINR(totalEst)}</div>
            {bidCount > 0 && <div style={{ fontSize:11, color:'var(--muted)' }}>{bidCount} bid{bidCount !== 1 ? 's' : ''}</div>}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-ghost btn-sm" style={{ flex:1 }} onClick={onView}>
            👁 Details
          </button>
          {showBidButton && (
            <button className="btn btn-secondary btn-sm" style={{ flex:2 }} onClick={onBid}>
              🔨 {myBid ? 'Raise Bid' : 'Place Bid'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}