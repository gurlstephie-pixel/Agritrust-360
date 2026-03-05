// Agritrust 360/src/components/bidding/BidHistory.jsx
import { formatINR } from '../../lib/utils.js'

export default function BidHistory({ bids = [] }) {
  if (!bids.length) return (
    <div style={{ color:'var(--muted)', fontSize:14, textAlign:'center', padding:'20px 0' }}>
      No bids placed yet.
    </div>
  )

  return (
    <div>
      {bids.map((b, i) => (
        <div key={b.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 0', borderBottom: i < bids.length - 1 ? '1px solid var(--border)' : 'none' }}>
          <div style={{ width:32, height:32, borderRadius:'50%', background: b.status === 'leading' ? 'var(--primary-light)' : 'var(--light)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, flexShrink:0 }}>
            {i === 0 ? '🥇' : `#${i+1}`}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:600, fontSize:14 }}>{b.traderName}</div>
            <div style={{ fontSize:12, color:'var(--muted)' }}>{b.time}</div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color: b.status === 'leading' ? 'var(--primary)' : 'var(--muted)', fontSize:16 }}>
              {formatINR(b.amount)}
            </div>
            <span className={`badge ${b.status === 'leading' ? 'badge-green' : 'badge-red'}`} style={{ fontSize:11 }}>
              {b.status === 'leading' ? 'Leading' : 'Outbid'}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}