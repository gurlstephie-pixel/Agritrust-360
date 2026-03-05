// src/pages/trader/TraderOrders.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

const TIMELINE = [
  { key:'bid_won',           label:'Bid Won'           },
  { key:'deposit_paid',      label:'10% Deposit Paid'  },
  { key:'mediator_assigned', label:'Mediator Assigned'  },
  { key:'in_transit',        label:'Pickup In Progress' },
  { key:'delivered',         label:'Delivered'          },
  { key:'settled',           label:'Payment Settled'    },
]
const STATUS_STEP = { pending:0, bid_won:1, deposit_paid:2, mediator_assigned:3, in_transit:4, delivered:5, settled:6 }

export default function TraderOrders() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const [txns, setTxns]   = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isDemoUser) { setTxns(userTransactions); return }
    if (!user?.supabaseId) return
    setLoading(true)
    supabase.from('transactions').select('*').eq('trader_id', user.supabaseId).order('created_at',{ascending:false})
      .then(({ data, error }) => { if (error) console.error(error.message); setTxns(data||[]); setLoading(false) })
  }, [user?.id, isDemoUser, userTransactions])

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300 }}>Loading orders…</div>

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:900, color:'#111' }}>My Orders</h2>
        <p style={{ color:'#6b7280', fontSize:14, marginTop:4 }}>{txns.length===0?'No orders yet':`${txns.length} order${txns.length!==1?'s':''}`}</p>
      </div>
      {txns.length === 0 ? (
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e5e7eb' }}>
          <EmptyState icon="📦" title="No orders yet" description="Your orders will appear here after you win a bid." />
        </div>
      ) : txns.map(t => {
        const amt  = t.amount||t.total_amount||0
        const step = STATUS_STEP[t.status]||0
        return (
          <div key={t.id} style={{ background:'#fff', borderRadius:16, padding:'22px 24px', marginBottom:16, border:'1px solid #e5e7eb' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
              <div>
                <h3 style={{ fontFamily:"'Syne',sans-serif", fontSize:18, fontWeight:800, color:'#111', marginBottom:4 }}>{t.crop||t.listing_crop||'Produce'}</h3>
                <p style={{ fontSize:13, color:'#6b7280' }}>Farmer: <strong>{t.farmerName||t.farmer_name||'—'}</strong></p>
              </div>
              <span style={{ fontSize:11, padding:'5px 12px', borderRadius:99, fontWeight:700, background:'rgba(41,128,185,0.10)', color:'#2980b9' }}>{t.status}</span>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:10, marginBottom:20 }}>
              {[
                { label:'Total Amount', val:formatINR(amt), color:'#111' },
                { label:'10% Deposit',  val:formatINR(amt*0.1), color:'#dc2626' },
                { label:'On Delivery',  val:formatINR(amt*0.9), color:'#2980b9' },
              ].map(c => (
                <div key={c.label} style={{ background:'#f9fafb', borderRadius:10, padding:'12px 14px', border:'1px solid #e5e7eb' }}>
                  <div style={{ fontSize:11, color:'#9ca3af', marginBottom:4 }}>{c.label}</div>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:900, fontSize:17, color:c.color }}>{c.val}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize:11, fontWeight:700, letterSpacing:'0.08em', color:'#9ca3af', textTransform:'uppercase', marginBottom:12 }}>Order Timeline</div>
            {TIMELINE.map((s,i) => {
              const done=i<step, cur=i===step-1
              return (
                <div key={s.key} style={{ display:'flex', alignItems:'flex-start', gap:14, paddingBottom:i<TIMELINE.length-1?18:0 }}>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'center', flexShrink:0 }}>
                    <div style={{ width:24, height:24, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:700, background:done?'#1a4d2e':cur?'#2980b9':'#e5e7eb', color:(done||cur)?'#fff':'#9ca3af' }}>
                      {done?'✓':i+1}
                    </div>
                    {i<TIMELINE.length-1 && <div style={{ width:2, height:18, background:done?'#1a4d2e':'#e5e7eb', marginTop:3 }} />}
                  </div>
                  <div style={{ paddingTop:3 }}>
                    <div style={{ fontSize:13, fontWeight:600, color:done?'#111':'#9ca3af' }}>{s.label}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}