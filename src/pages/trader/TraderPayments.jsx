// Agritrust 360/src/pages/trader/TraderPayments.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function TraderPayments() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const [dbTxns,  setDbTxns]  = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isDemoUser || !supabase || !user?.id) return
    setLoading(true)
    supabase.from('transactions').select('*')
      .eq('trader_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => { setDbTxns(data || []); setLoading(false) })
      .catch(() => { setDbTxns([]); setLoading(false) })
  }, [user?.id, isDemoUser])

  const txns         = isDemoUser ? userTransactions : (dbTxns ?? [])
  const totalValue   = txns.reduce((s, t) => s + (t.amount || t.total_amount || 0), 0)
  const totalDeposit = totalValue * 0.1

  const statusMap = {
    settled:           { label:'✅ Settled',    cls:'badge-green' },
    in_transit:        { label:'🚛 In Transit', cls:'badge-amber' },
    mediator_assigned: { label:'📋 Assigned',   cls:'badge-blue'  },
    pending:           { label:'⏳ Pending',    cls:'badge-grey'  },
  }
  const pctMap = { settled:100, in_transit:70, mediator_assigned:40, pending:10 }

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'var(--muted)' }}>Loading payments...</div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:'var(--dark)' }}>Payments</h2>
        <p style={{ color:'var(--muted)', fontSize:14, marginTop:4 }}>Deposits paid & outstanding balances</p>
      </div>

      {/* Banner */}
      <div style={{ background:'linear-gradient(135deg,#1a4d2e,#2d7a4f)', borderRadius:20, padding:'28px 32px', marginBottom:20, color:'#fff', display:'flex', justifyContent:'space-between', alignItems:'center', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', right:-20, top:-20, width:150, height:150, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        <div>
          <div style={{ fontSize:13, opacity:0.70, marginBottom:6 }}>Total Order Value</div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:38, fontWeight:800 }}>{formatINR(totalValue)}</div>
          <div style={{ fontSize:13, opacity:0.60, marginTop:6 }}>
            {txns.length === 0 ? 'No orders yet — win a bid to place your first order' : `Across ${txns.length} order${txns.length!==1?'s':''}`}
          </div>
        </div>
        {txns.length > 0 && (
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:12, opacity:0.65, marginBottom:4 }}>Deposits Paid</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:28, fontWeight:800, color:'#f4a025' }}>{formatINR(totalDeposit)}</div>
          </div>
        )}
      </div>

      {/* How it works */}
      <div style={{ background:'rgba(41,128,185,0.08)', border:'1px solid rgba(41,128,185,0.20)', borderRadius:12, padding:'14px 18px', marginBottom:20, display:'flex', alignItems:'flex-start', gap:10 }}>
        <span style={{ fontSize:16, flexShrink:0 }}>🛡️</span>
        <p style={{ fontSize:13, color:'var(--text)', margin:0, lineHeight:1.6 }}>
          <strong style={{ color:'#2980b9' }}>How it works:</strong> Pay 10% deposit on winning bid. Full payment is due on delivery confirmation. Funds are held securely in escrow until the mediator confirms delivery.
        </p>
      </div>

      {/* Empty state for new users */}
      {txns.length === 0 ? (
        <div className="card card-p">
          <EmptyState icon="💳" title="No payments yet"
            description="Your payment history will appear here once you win a bid and confirm an order. All payments are escrow-protected." />
        </div>
      ) : (
        <div className="card" style={{ overflow:'hidden' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1.5fr 1fr 1fr 1fr 80px', gap:12, padding:'12px 20px', background:'var(--light)', fontSize:11, fontWeight:700, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase' }}>
            <span>TXN ID</span><span>Crop</span><span>You Pay</span><span>Deposit Paid</span><span>Status</span><span>Escrow</span>
          </div>
          {txns.map((t, i) => {
            const amount = t.amount || t.total_amount || 0
            const pct    = pctMap[t.status] || 10
            const st     = statusMap[t.status] || { label:t.status, cls:'badge-grey' }
            return (
              <div key={t.id} style={{ display:'grid', gridTemplateColumns:'1fr 1.5fr 1fr 1fr 1fr 80px', gap:12, padding:'16px 20px', borderTop:i===0?'none':'1px solid var(--border)', alignItems:'center', fontSize:14 }}>
                <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:12, color:'var(--muted)' }}>
                  TXN-{String(i+1).padStart(4,'0')}
                </span>
                <span style={{ fontWeight:600 }}>{t.crop || t.listing_crop || 'Produce'}</span>
                <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700 }}>{formatINR(amount)}</span>
                <div>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'#f4a025' }}>{formatINR(amount*0.1)}</div>
                  <div style={{ fontSize:11, color:'var(--muted)' }}>10% deposit</div>
                </div>
                <span className={`badge ${st.cls}`} style={{ fontSize:11 }}>{st.label}</span>
                <div style={{ height:6, borderRadius:99, background:'var(--border)', overflow:'hidden' }}>
                  <div style={{ width:`${pct}%`, height:'100%', background:'linear-gradient(90deg,#f4a025,#2d7a4f)', borderRadius:99 }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}