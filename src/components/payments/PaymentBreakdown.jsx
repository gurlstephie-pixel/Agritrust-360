// Agritrust 360/src/components/payments/PaymentBreakdown.jsx
import { formatINR, computePayouts } from '../../lib/utils.js'

export default function PaymentBreakdown({ total }) {
  const { deposit, farmer, logistics, platform } = computePayouts(total)

  const rows = [
    { label:'🌾 Farmer Payout',   pct:'85%', amount:farmer,   color:'var(--primary)'  },
    { label:'🚚 logistics Commission', pct:'5%', amount:logistics, color:'var(--info)'    },
    { label:'🏛️ Platform Fee',    pct:'10%', amount:platform, color:'var(--muted)'     },
  ]

  return (
    <div style={{ background:'var(--light)', borderRadius:14, padding:20 }}>
      <div style={{ fontSize:13, fontWeight:700, color:'var(--muted)', marginBottom:14, textTransform:'uppercase', letterSpacing:'0.08em' }}>
        Payment Distribution
      </div>

      <div style={{ display:'flex', gap:6, marginBottom:16 }}>
        {rows.map(r => (
          <div key={r.label} style={{ flex: r.pct === '85%' ? 85 : r.pct === '5%' ? 5 : 10, height:8, borderRadius:4, background:r.color, opacity:0.85 }} />
        ))}
      </div>

      {rows.map(r => (
        <div key={r.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'8px 0', borderBottom:'1px solid var(--border)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:10, height:10, borderRadius:'50%', background:r.color }} />
            <span style={{ fontSize:13 }}>{r.label}</span>
            <span className="badge" style={{ background: r.color + '18', color:r.color, fontSize:11 }}>{r.pct}</span>
          </div>
          <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, color:r.color }}>{formatINR(r.amount)}</span>
        </div>
      ))}

      <div style={{ display:'flex', justifyContent:'space-between', marginTop:12, paddingTop:10, borderTop:'2px solid var(--border)' }}>
        <span style={{ fontWeight:700 }}>Total Order Value</span>
        <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:18 }}>{formatINR(total)}</span>
      </div>
      <div style={{ display:'flex', justifyContent:'space-between', marginTop:6 }}>
        <span style={{ fontSize:13, color:'var(--muted)' }}>Deposit (paid upfront)</span>
        <span style={{ fontWeight:600, color:'var(--secondary-dark)' }}>{formatINR(deposit)}</span>
      </div>
    </div>
  )
}