// src/pages/mediator/MediatorDashboard.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR } from '../../lib/utils.js'
import { useNavigate } from 'react-router-dom'

const MOCK_TASKS = [
  { id:'t1', crop:'Organic Tomatoes', farmerName:'Rajan Patel', traderName:'Arjun Mehta', location:'Nashik', status:'assigned',   pickupDate:'Feb 25, 2026' },
  { id:'t2', crop:'Basmati Rice',     farmerName:'Rajan Patel', traderName:'Sneha Gupta', location:'Pune',   status:'in_transit', pickupDate:'Feb 24, 2026' },
]

export default function MediatorDashboard() {
  const { user, isDemoUser, userTransactions } = useAuth()
  const navigate = useNavigate()
  const [tasks,   setTasks]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemoUser) { setTasks(MOCK_TASKS); setLoading(false); return }
    if (!user?.supabaseId) return
    supabase.from('transactions').select('*').eq('mediator_id', user.supabaseId).order('created_at',{ascending:false})
      .then(({ data }) => { setTasks(data||[]); setLoading(false) })
  }, [user?.id, isDemoUser])

  const commission  = userTransactions.reduce((s,t) => s+(t.amount||t.total_amount||0), 0) * 0.02
  const activeTasks = tasks.filter(t => t.status==='assigned'||t.status==='in_transit')

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <div style={{ fontFamily:"'Syne',sans-serif", fontSize:26, fontWeight:900, color:'#111' }}>
          Good {new Date().getHours()<12?'morning':'afternoon'}, {user?.name?.split(' ')[0]}! 🚛
        </div>
        <div style={{ color:'#6b7280', fontSize:14, marginTop:4 }}>Ready to deliver today's hauls</div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:28 }}>
        {[
          { icon:'📋', label:'Assigned Tasks', value:tasks.length,   color:'#7c3aed', path:'tasks' },
          { icon:'🚛', label:'Active Pickups', value:activeTasks.length, color:'#f4a025', path:'tasks' },
          { icon:'✅', label:'Completed',       value:tasks.filter(t=>t.status==='settled'||t.status==='delivered').length, color:'#16a34a', path:'tasks' },
          { icon:'💰', label:'Commission',     value:formatINR(commission), color:'#2980b9', path:'payments' },
        ].map(s => (
          <div key={s.label} onClick={() => navigate(`/mediator/${s.path}`)}
            style={{ background:'#fff', borderRadius:16, padding:'20px 22px', border:'1px solid #e5e7eb', cursor:'pointer', transition:'all 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.boxShadow='0 4px 16px rgba(0,0,0,0.10)'}
            onMouseLeave={e => e.currentTarget.style.boxShadow='none'}>
            <div style={{ fontSize:36, marginBottom:12 }}>{s.icon}</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:900, fontSize:26, color:s.color }}>{s.value}</div>
            <div style={{ fontSize:14, fontWeight:600, color:'#374151', marginTop:4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Active tasks */}
      <div style={{ background:'#fff', borderRadius:16, overflow:'hidden', border:'1px solid #e5e7eb' }}>
        <div style={{ padding:'16px 22px', display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:'1px solid #f3f4f6' }}>
          <div style={{ fontWeight:700, fontSize:16 }}>Active Tasks</div>
          <button onClick={() => navigate('/mediator/tasks')} style={{ fontSize:13, color:'#7c3aed', fontWeight:700, border:'none', background:'transparent', cursor:'pointer' }}>View All →</button>
        </div>
        {loading ? <div style={{ padding:32, textAlign:'center', color:'#9ca3af' }}>Loading…</div>
          : activeTasks.length===0 ? (
            <div style={{ padding:32, textAlign:'center', color:'#9ca3af' }}>
              <div style={{ fontSize:36, marginBottom:8 }}>✅</div>
              <div style={{ fontWeight:700 }}>No active tasks right now</div>
            </div>
          ) : activeTasks.map(t => (
            <div key={t.id} style={{ padding:'14px 22px', borderBottom:'1px solid #f9fafb', display:'flex', alignItems:'center', gap:16 }}>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:14 }}>{t.crop}</div>
                <div style={{ fontSize:12, color:'#9ca3af' }}>{t.farmerName} → {t.traderName} · {t.location}</div>
              </div>
              <span style={{ fontSize:12, padding:'4px 12px', borderRadius:99, fontWeight:700, background:t.status==='in_transit'?'rgba(244,160,37,0.12)':'rgba(124,58,237,0.10)', color:t.status==='in_transit'?'#f4a025':'#7c3aed' }}>
                {t.status==='in_transit'?'🚛 In Transit':'📋 Assigned'}
              </span>
            </div>
          ))}
      </div>

      <style>{`@keyframes anim-fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} } .anim-fadeIn{animation:anim-fadeIn 0.4s ease}`}</style>
    </div>
  )
}