// Agritrust 360/src/components/payments/TransactionRow.jsx
import { formatINR, txnStatusLabel, txnStatusBadge } from '../../lib/utils.js'
import ProgressBar from '../ui/ProgressBar.jsx'

const STEP_PCT = { pending_deposit:15, deposit_paid:35, logistics_assigned:50, in_transit:70, delivered:90, settled:100 }

export default function TransactionRow({ transaction, shareAmount, shareLabel }) {
  const { id, crop, amount, status } = transaction
  return (
    <tr>
      <td><div style={{ fontWeight:600 }}>TXN-{String(id).padStart(4,'0')}</div></td>
      <td>{crop}</td>
      <td><span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:15 }}>{formatINR(amount)}</span></td>
      <td>
        <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:16 }}>
          {formatINR(shareAmount)}
        </span>
        {shareLabel && <div style={{ fontSize:11, color:'var(--muted)' }}>{shareLabel}</div>}
      </td>
      <td><span className={`badge ${txnStatusBadge(status)}`}>{txnStatusLabel(status)}</span></td>
      <td>
        <ProgressBar value={STEP_PCT[status] || 0} max={100} style={{ width:80 }} />
      </td>
    </tr>
  )
}