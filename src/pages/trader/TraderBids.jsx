// src/pages/trader/TraderBids.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function TraderBids() {
  const { user, isDemoUser, userBids } = useAuth()
  const [bids, setBids]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemoUser) { setBids(userBids); setLoading(false); return }
    if (!user?.supabaseId) return
    supabase.from('bids').select('*').eq('trader_id', user.supabaseId).order('created_at',{ascending:false})
      .then(({ data, error }) => { if (error) console.error(error.message); setBids(data||[]); setLoading(false) })
  }, [user?.id, isDemoUser, userBids])

  const BADGE = { winning:'rgba(41,128,185,0.12)', pending:'rgba(244,160,37,0.12)', accepted:'rgba(22,163,74,0.12)', rejected:'rgba(220,38,38,0.10)' }
  const BADGE_CLR = { winning:'#2980b9', pending:'#f4a025', accepted:'#16a34a', rejected:'#dc2626' }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300 }}>Loading bids…</div>

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:900, color:'#111' }}>My Bids</h2>
        <p style={{ color:'#6b7280', fontSize:14, marginTop:4 }}>{bids.length} bid{bids.length!==1?'s':''} placed</p>
      </div>
      {bids.length === 0 ? (
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e5e7eb' }}>
          <EmptyState icon="🤝" title="No bids placed yet" description="Browse available crops and place bids to get started." />
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {bids.map((b,i) => (
            <div key={b.id||i} style={{ background:'#fff', borderRadius:14, padding:'16px 22px', border:'1px solid #e5e7eb', display:'flex', alignItems:'center', gap:16 }}>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:16 }}>{b.crop||b.listing_crop||'Produce'}</div>
                <div style={{ fontSize:12, color:'#9ca3af', marginTop:2 }}>{formatDate(b.createdAt||b.created_at)}</div>
              </div>
              <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:900, fontSize:20, color:'#2980b9' }}>{formatINR(b.amount||b.bid_amount)}/kg</div>
              <span style={{ padding:'5px 12px', borderRadius:99, background:BADGE[b.status]||BADGE.pending, color:BADGE_CLR[b.status]||'#f4a025', fontSize:12, fontWeight:700, textTransform:'capitalize' }}>
                {b.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}