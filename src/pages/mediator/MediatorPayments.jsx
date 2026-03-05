// src/pages/mediator/MediatorPayments.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function MediatorPayments() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const [txns, setTxns]   = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isDemoUser) { setTxns(userTransactions); return }
    if (!user?.supabaseId) return
    setLoading(true)
    supabase.from('transactions').select('*').or(`mediator_id.eq.${user.supabaseId}`).order('created_at',{ascending:false})
      .then(({ data }) => { setTxns(data||[]); setLoading(false) })
  }, [user?.id, isDemoUser, userTransactions])

  const total      = txns.reduce((s,t) => s+(t.amount||t.total_amount||0), 0)
  const commission = total * 0.02

  if (loading) return <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300 }}>Loading payments…</div>

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:900, color:'#111' }}>Payments & Commission</h2>
        <p style={{ color:'#6b7280', fontSize:14, marginTop:4 }}>Your earnings from deliveries</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:16, marginBottom:24 }}>
        {[
          { label:'Total Transaction Value', value:formatINR(total), icon:'💰', color:'#111' },
          { label:'Your Commission (2%)',     value:formatINR(commission), icon:'✅', color:'#16a34a' },
        ].map(c => (
          <div key={c.label} style={{ background:'#fff', borderRadius:16, padding:'22px 24px', border:'1px solid #e5e7eb' }}>
            <div style={{ fontSize:32, marginBottom:10 }}>{c.icon}</div>
            <div style={{ fontSize:12, color:'#9ca3af', marginBottom:4 }}>{c.label}</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:900, fontSize:28, color:c.color }}>{c.value}</div>
          </div>
        ))}
      </div>

      {txns.length===0 ? (
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e5e7eb' }}>
          <EmptyState icon="💰" title="No commission yet" description="Complete deliveries to start earning your 2% commission." />
        </div>
      ) : (
        <div style={{ background:'#fff', borderRadius:16, overflow:'hidden', border:'1px solid #e5e7eb' }}>
          {txns.map((t,i) => (
            <div key={t.id} style={{ display:'grid', gridTemplateColumns:'1fr 1.5fr 1fr 1fr', gap:16, padding:'16px 22px', borderTop:i===0?'none':'1px solid #f9fafb', alignItems:'center', fontSize:14 }}>
              <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:12, color:'#9ca3af' }}>TXN-{String(i+1).padStart(4,'0')}</span>
              <div>
                <div style={{ fontWeight:700 }}>{t.crop||'Produce'}</div>
                <div style={{ fontSize:12, color:'#9ca3af' }}>{t.farmerName||'Farmer'} → {t.traderName||'Trader'}</div>
              </div>
              <div>
                <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'#16a34a' }}>{formatINR((t.amount||t.total_amount||0)*0.02)}</div>
                <div style={{ fontSize:11, color:'#9ca3af' }}>2% commission</div>
              </div>
              <span style={{ fontSize:12, color:t.status==='settled'?'#16a34a':'#f4a025', fontWeight:700, textTransform:'capitalize' }}>{t.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}