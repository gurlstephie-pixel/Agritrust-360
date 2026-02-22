// agriconnect/src/pages/mediator/MediatorDashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR, computePayouts } from '../../lib/utils.js'
import StatCard from '../../components/ui/StatCard.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Button from '../../components/ui/Button.jsx'

export default function MediatorDashboard() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const navigate = useNavigate()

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

  const txns    = isDemoUser ? userTransactions : (dbTxns ?? [])
  const pending = txns.filter(t => t.status === 'in_transit' || t.status === 'mediator_assigned')
  const done    = txns.filter(t => t.status === 'delivered' || t.status === 'settled')
  const totalComm = txns.reduce((s, t) => s + computePayouts(t.amount || t.total_amount || 0).mediator, 0)

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'var(--muted)' }}>Loading...</div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:26, fontWeight:800, color:'var(--dark)' }}>
          Hi {user?.name?.split(' ')[0]}! 🚚
        </h2>
        <p style={{ color:'var(--muted)', marginTop:4 }}>
          {pending.length === 0
            ? isDemoUser ? 'You are viewing demo data.' : 'No active assignments right now.'
            : `You have ${pending.length} active pickup assignment${pending.length!==1?'s':''}.`}
        </p>
      </div>

      <div className="grid-4 anim-stagger" style={{ marginBottom:28 }}>
        <StatCard icon="📋" label="Active Tasks"    value={pending.length}        color="var(--info)"      />
        <StatCard icon="✅" label="Deliveries Done" value={done.length}           color="var(--primary)"   />
        <StatCard icon="💵" label="Commissions"     value={totalComm > 0 ? formatINR(totalComm) : '₹0'} color="var(--secondary)" />
        <StatCard icon="⭐" label="Rating"          value={isDemoUser ? '4.9 ★' : '— ★'} color="var(--accent)" />
      </div>

      <div className="card card-p">
        <div className="section-header">
          <div className="section-title" style={{ fontSize:17 }}>Active Pickup Tasks</div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/mediator/tasks')}>View All</Button>
        </div>

        {pending.length === 0 ? (
          <EmptyState icon="✅" title="All clear!" description="No pending pickups right now. New tasks will appear here when traders place orders." />
        ) : pending.map(t => (
          <div key={t.id} style={{ display:'flex', gap:16, alignItems:'center', padding:'14px 0', borderBottom:'1px solid var(--border)' }}>
            <div style={{ width:48, height:48, borderRadius:12, background:'var(--info-light)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, flexShrink:0 }}>🚚</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:600, fontSize:15 }}>{t.crop || t.listing_crop || 'Produce'}</div>
              <div style={{ fontSize:13, color:'var(--muted)', marginTop:2 }}>
                From: <strong>{t.farmerName || t.farmer_name || '—'}</strong> → To: <strong>{t.traderName || t.trader_name || '—'}</strong>
              </div>
            </div>
            <div style={{ textAlign:'right' }}>
              <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:'var(--primary)' }}>
                {formatINR(t.amount || t.total_amount || 0)}
              </div>
              <span className={`badge ${t.status==='in_transit'?'badge-amber':'badge-blue'}`} style={{ fontSize:11 }}>
                {t.status==='in_transit' ? '🚛 In Transit' : '📋 Assigned'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}