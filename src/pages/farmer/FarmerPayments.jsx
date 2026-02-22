// agriconnect/src/pages/farmer/FarmerPayments.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR, computePayouts } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function FarmerPayments() {
  const { user, isDemoUser, userTransactions } = useAuth()

  const [dbTxns,  setDbTxns]  = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Real users only — demo users use mock context data
    if (isDemoUser || !supabase || !user?.id) return
    setLoading(true)
    supabase
      .from('transactions')
      .select('*')
      .eq('farmer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => { setDbTxns(data || []); setLoading(false) })
      .catch(() => { setDbTxns([]);  setLoading(false) })
  }, [user?.id, isDemoUser])

  // Demo → mock context data filtered by F001
  // Real → Supabase data (empty array until they have transactions)
  const txns = isDemoUser ? userTransactions : (dbTxns ?? [])

  const totalEarned = txns.reduce((s, t) => {
    const amt = t.amount || t.total_amount || 0
    return s + computePayouts(amt).farmer
  }, 0)

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'var(--muted)' }}>
      Loading payments...
    </div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:'var(--dark)' }}>Payments</h2>
        <p style={{ color:'var(--muted)', fontSize:14, marginTop:4 }}>Your earnings & escrow status</p>
      </div>

      {/* Total Earnings Banner */}
      <div style={{
        background:'linear-gradient(135deg,#1a4d2e 0%,#2d7a4f 100%)',
        borderRadius:20, padding:'32px 36px', marginBottom:20, color:'#fff',
        position:'relative', overflow:'hidden',
      }}>
        <div style={{ position:'absolute', right:-20, top:-20, width:160, height:160, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        <div style={{ fontSize:13, opacity:0.70, marginBottom:8, fontWeight:500 }}>Total Earnings (All Time)</div>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:42, fontWeight:800, marginBottom:8 }}>
          {formatINR(totalEarned)}
        </div>
        <div style={{ fontSize:13, opacity:0.60 }}>
          {txns.length === 0
            ? 'No transactions yet — earnings appear here when orders are completed'
            : `Your 85% share across ${txns.length} transaction${txns.length !== 1 ? 's' : ''}`}
        </div>
      </div>

      {/* Empty state for new users */}
      {txns.length === 0 ? (
        <div className="card card-p">
          <EmptyState
            icon="💳"
            title="No payments yet"
            description="Your earnings will appear here once traders place and complete bids on your listings. All payments are escrow-protected."
          />
        </div>
      ) : (
        <>
          {txns.map(t => {
            const amount  = t.amount || t.total_amount || 0
            const payouts = computePayouts(amount)
            const pct     = t.status === 'settled' ? 100
                          : t.status === 'in_transit' ? 70
                          : t.status === 'mediator_assigned' ? 40 : 10
            const statusMap = {
              settled:           { label:'✅ Settled',   cls:'badge-green' },
              in_transit:        { label:'🚛 In Transit', cls:'badge-amber' },
              mediator_assigned: { label:'📋 Assigned',  cls:'badge-blue'  },
              pending:           { label:'⏳ Pending',   cls:'badge-grey'  },
            }
            const st = statusMap[t.status] || { label: t.status, cls:'badge-grey' }

            return (
              <div key={t.id} style={{
                background:'linear-gradient(135deg,#1a4d2e 0%,#2d7a4f 100%)',
                borderRadius:16, padding:'24px 28px', marginBottom:16, color:'#fff',
              }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:18 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8, fontWeight:700, fontSize:15 }}>
                    🛡️ <span>🔒 Escrow Protected</span>
                  </div>
                  <span className={`badge ${st.cls}`} style={{ fontSize:11 }}>{st.label}</span>
                </div>

                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', marginBottom:18 }}>
                  <div>
                    <div style={{ fontSize:12, opacity:0.65, marginBottom:4 }}>Total Value</div>
                    <div style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:800 }}>{formatINR(amount)}</div>
                    <div style={{ fontSize:12, opacity:0.60, marginTop:4 }}>
                      {t.crop || t.listing_crop || 'Produce'} · {t.traderName || t.trader_name || 'Trader'}
                    </div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:12, opacity:0.65 }}>Deposit Paid</div>
                    <div style={{ fontFamily:"'Syne',sans-serif", fontSize:20, fontWeight:700, color:'#f4a025' }}>
                      {formatINR(amount * 0.1)}
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, opacity:0.65, marginBottom:6 }}>
                    <span>Escrow Progress</span><span>{pct}%</span>
                  </div>
                  <div style={{ height:6, borderRadius:99, background:'rgba(255,255,255,0.15)', overflow:'hidden' }}>
                    <div style={{ width:`${pct}%`, height:'100%', borderRadius:99, background:'linear-gradient(90deg,#f4a025,#4ade80)', transition:'width 1s ease' }} />
                  </div>
                </div>

                <div style={{ display:'flex', gap:0, paddingTop:16, borderTop:'1px solid rgba(255,255,255,0.12)' }}>
                  {[
                    { label:'Your Share (85%)', value:payouts.farmer,   color:'#4ade80' },
                    { label:'Mediator (10%)',   value:payouts.mediator, color:'#60a5fa' },
                    { label:'Platform (5%)',    value:payouts.platform, color:'rgba(255,255,255,0.45)' },
                  ].map((p,i) => (
                    <div key={i} style={{ flex:1, textAlign:'center', borderRight: i<2 ? '1px solid rgba(255,255,255,0.10)' : 'none' }}>
                      <div style={{ fontSize:10, opacity:0.60, marginBottom:3 }}>{p.label}</div>
                      <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:p.color, fontSize:14 }}>{formatINR(p.value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}

          {/* Distribution legend */}
          <div className="card card-p" style={{ marginTop:4 }}>
            <div style={{ fontSize:11, fontWeight:700, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', marginBottom:12 }}>
              Payment Distribution
            </div>
            <div style={{ height:8, borderRadius:99, overflow:'hidden', display:'flex', marginBottom:10 }}>
              <div style={{ width:'85%', background:'var(--primary)' }} />
              <div style={{ width:'10%', background:'var(--info)' }} />
              <div style={{ width:'5%',  background:'var(--border)' }} />
            </div>
            <div style={{ display:'flex', gap:24, fontSize:12, color:'var(--muted)' }}>
              <span>🟢 You — 85%</span>
              <span>🔵 Mediator — 10%</span>
              <span>⚪ Platform — 5%</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}