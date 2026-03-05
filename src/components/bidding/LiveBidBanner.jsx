// Agritrust 360/src/components/bidding/LiveBidBanner.jsx

export default function LiveBidBanner({ bidCount = 0 }) {
  return (
    <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'5px 12px', borderRadius:20, background:'rgba(232,93,38,0.10)', border:'1px solid rgba(232,93,38,0.25)' }}>
      <span className="live-dot" />
      <span style={{ fontSize:12, fontWeight:700, color:'var(--accent)' }}>
        LIVE · {bidCount} bidder{bidCount !== 1 ? 's' : ''}
      </span>
    </div>
  )
}