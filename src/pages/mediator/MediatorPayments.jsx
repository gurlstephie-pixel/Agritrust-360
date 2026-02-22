// agriconnect/src/pages/mediator/MediatorPayments.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR, computePayouts } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function MediatorPayments() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const [dbTxns,  setDbTxns]  = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isDemoUser || !supabase || !user?.id) return
    setLoading(true)
    supabase.from('transactions').select('*')
      .eq('mediator_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => { setDbTxns(data || []); setLoading(false) })
      .catch(() => { setDbTxns([]); setLoading(false) })
  }, [user?.id, isDemoUser])

  const txns         = isDemoUser ? userTransactions : (dbTxns ?? [])
  const totalComm    = txns.reduce((s, t) => s + computePayouts(t.amount || t.total_amount || 0).mediator, 0)
  const pctMap       = { settled:100, in_transit:70, mediator_assigned:40, pending:10 }
  const statusMap    = {
    settled:           { label:'✅ Settled',    cls:'badge-green' },
    in_transit:        { label:'🚛 In Transit', cls:'badge-amber' },
    mediator_assigned: { label:'📋 Assigned',   cls:'badge-blue'  },
    pending:           { label:'⏳ Pending',    cls:'badge-grey'  },
  }

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'var(--muted)' }}>Loading payments...</div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:'var(--dark)' }}>Commission Payments</h2>
        <p style={{ color:'var(--muted)', fontSize:14, marginTop:4 }}>Your 5% share on all deliveries</p>
      </div>

      {/* Banner */}
      <div style={{ background:'linear-gradient(135deg,#1a4d2e,#2d7a4f)', borderRadius:20, padding:'28px 32px', marginBottom:20, color:'#fff', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', right:-20, top:-20, width:150, height:150, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        <div style={{ fontSize:13, opacity:0.70, marginBottom:6 }}>Total Commissions Earned</div>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:38, fontWeight:800 }}>{formatINR(totalComm)}</div>
        <div style={{ fontSize:13, opacity:0.60, marginTop:6 }}>
          {txns.length === 0
            ? 'No deliveries yet — commissions appear here once you complete a task'
            : `5% commission across ${txns.length} deliver${txns.length!==1?'ies':'y'}`}
        </div>
      </div>

      {/* Empty state */}
      {txns.length === 0 ? (
        <div className="card card-p">
          <EmptyState icon="🚚" title="No commissions yet"
            description="Your 5% commission on each delivery will appear here once you are assigned to and complete a pickup task." />
        </div>
      ) : (
        <>
          {/* Top commission cards */}
          {txns.slice(0,3).map(t => {
            const amount     = t.amount || t.total_amount || 0
            const commission = computePayouts(amount).mediator
            return (
              <div key={t.id} style={{ background:'var(--light)', border:'1px solid var(--border)', borderRadius:14, padding:'18px 20px', marginBottom:12, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div>
                  <div style={{ fontWeight:700, fontSize:15, color:'var(--dark)', marginBottom:4 }}>{t.crop || 'Produce'}</div>
                  <div style={{ fontSize:13, color:'var(--muted)' }}>
                    {t.farmerName||t.farmer_name||'Farmer'} → {t.traderName||t.trader_name||'Trader'}
                  </div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:12, color:'var(--muted)', marginBottom:2 }}>Your Commission</div>
                  <div style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'var(--secondary)' }}>{formatINR(commission)}</div>
                  <div style={{ fontSize:11, color:'var(--muted)' }}>5% of {formatINR(amount)}</div>
                </div>
              </div>
            )
          })}

          {/* Full history table */}
          <div style={{ fontSize:11, fontWeight:700, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', margin:'24px 0 12px' }}>Full History</div>
          <div className="card" style={{ overflow:'hidden' }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1.2fr 1fr 1fr 1fr 80px', gap:12, padding:'12px 20px', background:'var(--light)', fontSize:11, fontWeight:700, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase' }}>
              <span>TXN ID</span><span>Crop</span><span>Order Value</span><span>Commission (5%)</span><span>Status</span><span>Escrow</span>
            </div>
            {txns.map((t, i) => {
              const amount     = t.amount || t.total_amount || 0
              const commission = computePayouts(amount).mediator
              const pct        = pctMap[t.status] || 10
              const st         = statusMap[t.status] || { label:t.status, cls:'badge-grey' }
              return (
                <div key={t.id} style={{ display:'grid', gridTemplateColumns:'1fr 1.2fr 1fr 1fr 1fr 80px', gap:12, padding:'16px 20px', borderTop:i===0?'none':'1px solid var(--border)', alignItems:'center', fontSize:14 }}>
                  <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:12, color:'var(--muted)' }}>TXN-{String(i+1).padStart(4,'0')}</span>
                  <span style={{ fontWeight:600 }}>{t.crop||t.listing_crop||'Produce'}</span>
                  <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700 }}>{formatINR(amount)}</span>
                  <div>
                    <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'var(--secondary)' }}>{formatINR(commission)}</div>
                    <div style={{ fontSize:11, color:'var(--muted)' }}>5% commission</div>
                  </div>
                  <span className={`badge ${st.cls}`} style={{ fontSize:11 }}>{st.label}</span>
                  <div style={{ height:6, borderRadius:99, background:'var(--border)', overflow:'hidden' }}>
                    <div style={{ width:`${pct}%`, height:'100%', background:'linear-gradient(90deg,#f4a025,#2d7a4f)', borderRadius:99 }} />
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}