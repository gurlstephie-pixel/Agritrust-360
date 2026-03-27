// Agritrust 360/src/components/payments/EscrowCard.jsx
import { IconShield } from '../ui/Icons.jsx'
import ProgressBar from '../ui/ProgressBar.jsx'
import { formatINR, txnStatusLabel, txnStatusBadge } from '../../lib/utils.js'

const STEP_PCT = {
  pending_deposit:   15,
  deposit_paid:      35,
  logistics_assigned: 50,
  in_transit:        70,
  delivered:         90,
  settled:          100,
}

export default function EscrowCard({ transaction }) {
  const { status, amount, deposit } = transaction
  const pct = STEP_PCT[status] || 0

  return (
    <div style={{ background:'linear-gradient(135deg,var(--dark),var(--primary))', borderRadius:20, padding:28, color:'#fff', marginBottom:28, position:'relative', overflow:'hidden' }}>
      <div style={{ position:'absolute', right:-30, top:-30, width:180, height:180, borderRadius:'50%', background:'rgba(255,255,255,0.04)', pointerEvents:'none' }} />
      <div style={{ position:'relative' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
          <IconShield size={20} color="rgba(255,255,255,0.70)" />
          <span style={{ fontSize:14, fontWeight:700, opacity:0.7 }}>🔒 Escrow Protected</span>
          <span className={`badge ${txnStatusBadge(status)}`} style={{ marginLeft:'auto' }}>
            {txnStatusLabel(status)}
          </span>
        </div>

        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:20 }}>
          <div>
            <div style={{ fontSize:13, opacity:0.6, marginBottom:4 }}>Total Value</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:38, fontWeight:800 }}>
              {formatINR(amount)}
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:13, opacity:0.6, marginBottom:4 }}>Deposit Paid</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:700, color:'rgba(244,160,37,0.90)' }}>
              {formatINR(deposit)}
            </div>
          </div>
        </div>

        <div style={{ marginBottom:8, display:'flex', justifyContent:'space-between', fontSize:12, opacity:0.6 }}>
          <span>Escrow Progress</span>
          <span>{pct}%</span>
        </div>
        <ProgressBar value={pct} max={100} height={6} style={{ background:'rgba(255,255,255,0.15)' }} />
      </div>
    </div>
  )
}