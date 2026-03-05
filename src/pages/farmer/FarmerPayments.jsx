// src/pages/farmer/FarmerPayments.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function FarmerPayments() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const [txns, setTxns]   = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isDemoUser) { setTxns(userTransactions); return }
    if (!user?.supabaseId) return
    setLoading(true)
    supabase.from('transactions').select('*').eq('farmer_id', user.supabaseId).order('created_at',{ascending:false})
      .then(({ data, error }) => { if (error) console.error(error.message); setTxns(data||[]); setLoading(false) })
  }, [user?.id, isDemoUser, userTransactions])

  const total = txns.reduce((s,t) => s+(t.amount||t.total_amount||0), 0)
  const STATUS_CLR = { settled:'#16a34a', in_transit:'#f4a025', mediator_assigned:'#2980b9', pending:'#9ca3af' }
  const STATUS_LBL = { settled:'✅ Settled', in_transit:'🚛 In Transit', mediator_assigned:'📋 Assigned', pending:'⏳ Pending' }

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'#9ca3af' }}>Loading payments…</div>

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:900, color:'#111' }}>Payments</h2>
        <p style={{ color:'#6b7280', fontSize:14, marginTop:4 }}>Income from your crop sales</p>
      </div>

      <div style={{ background:'linear-gradient(135deg,#1a4d2e,#2d7a4f)', borderRadius:20, padding:'28px 32px', marginBottom:20, color:'#fff' }}>
        <div style={{ fontSize:13, opacity:0.70, marginBottom:6 }}>Total Revenue</div>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:40, fontWeight:900 }}>{formatINR(total)}</div>
        <div style={{ fontSize:13, opacity:0.60, marginTop:6 }}>
          {txns.length === 0 ? 'No sales yet — list your crops to start earning' : `Across ${txns.length} sale${txns.length!==1?'s':''}`}
        </div>
      </div>

      {txns.length === 0 ? (
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e5e7eb' }}>
          <EmptyState icon="💰" title="No payments yet" description="Your payments will appear here once you complete a sale through the platform." />
        </div>
      ) : (
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e5e7eb', overflow:'hidden' }}>
          {txns.map((t,i) => (
            <div key={t.id} style={{ display:'grid', gridTemplateColumns:'1fr 1.5fr 1fr 1fr 1fr', gap:16, padding:'16px 22px', borderTop:i===0?'none':'1px solid #f9fafb', alignItems:'center' }}>
              <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:12, color:'#9ca3af' }}>TXN-{String(i+1).padStart(4,'0')}</span>
              <div>
                <div style={{ fontWeight:700, fontSize:14 }}>{t.crop || t.listing_crop || 'Produce'}</div>
                <div style={{ fontSize:12, color:'#9ca3af' }}>{t.traderName || t.trader_name || 'Trader'}</div>
              </div>
              <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:900, fontSize:16, color:'#1a4d2e' }}>{formatINR(t.amount||t.total_amount)}</span>
              <div style={{ fontSize:11, padding:'4px 10px', borderRadius:99, background:`${STATUS_CLR[t.status]}18`, color:STATUS_CLR[t.status]||'#9ca3af', fontWeight:700, width:'fit-content' }}>
                {STATUS_LBL[t.status] || t.status}
              </div>
              <span style={{ fontSize:12, color:'#9ca3af' }}>{formatDate(t.createdAt||t.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}