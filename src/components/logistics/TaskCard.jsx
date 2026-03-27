// Agritrust 360/src/components/logistics/TaskCard.jsx
import Timeline from './Timeline.jsx'
import { formatINR, computePayouts, txnStatusLabel, txnStatusBadge } from '../../lib/utils.js'
import { IconCheck, IconPhone } from '../ui/Icons.jsx'

export default function TaskCard({ transaction, onConfirmDelivery, onContact }) {
  const { crop, farmerName, traderName, amount, status, timeline } = transaction
  const { logistics } = computePayouts(amount)

  return (
    <div className="card card-p anim-slideUp" style={{ marginBottom:16 }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 }}>
        <div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:20 }}>{crop}</div>
          <div style={{ color:'var(--muted)', fontSize:13, marginTop:4 }}>
            From <strong>{farmerName}</strong> → To <strong>{traderName}</strong>
          </div>
        </div>
        <span className={`badge ${txnStatusBadge(status)}`}>{txnStatusLabel(status)}</span>
      </div>

      {/* Earnings */}
      <div className="grid-2" style={{ gap:10, marginBottom:20 }}>
        <div style={{ background:'var(--light)', borderRadius:12, padding:14 }}>
          <div style={{ fontSize:12, color:'var(--muted)' }}>Order Value</div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:22 }}>{formatINR(amount)}</div>
        </div>
        <div style={{ background:'var(--primary-light)', borderRadius:12, padding:14 }}>
          <div style={{ fontSize:12, color:'var(--muted)' }}>Your Commission (5%)</div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:22, color:'var(--primary)' }}>{formatINR(logistics)}</div>
        </div>
      </div>

      {/* Timeline */}
      <div style={{ marginBottom:20 }}>
        <div style={{ fontSize:12, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:12 }}>
          Delivery Timeline
        </div>
        <Timeline steps={timeline} />
      </div>

      {/* Actions */}
      {status === 'in_transit' && (
        <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
          <button className="btn btn-primary" onClick={onConfirmDelivery}>
            <IconCheck size={16} /> Confirm Delivery
          </button>
          <button className="btn btn-ghost" onClick={onContact}>
            <IconPhone size={16} /> Contact Farmer
          </button>
        </div>
      )}
    </div>
  )
}