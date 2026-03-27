// src/pages/logistics/EscrowDashboard.jsx
// Pure Supabase escrow — logistics approves or rejects
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import { fetchlogisticsEscrow, releaseFunds, rejectAndRefund, calcSplits } from '../../services/escrowService.js'
import EscrowStatusBadge from '../../components/escrow/EscrowStatusBadge.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'

const DEMO_PENDING = [
  { id: 'esc-1', crop: 'Organic Tomatoes', farmer_name: 'Rajan Patel', trader_name: 'Arjun Mehta', amount: 29000,  escrow_status: 'payment_held', farmer_share: 26100, logistics_share: 1450, platform_share: 1450, payment_ref: 'ESC-DEMO-001', created_at: new Date(Date.now() - 5400000).toISOString() },
  { id: 'esc-2', crop: 'Basmati Rice',     farmer_name: 'Rajan Patel', trader_name: 'Sneha Gupta',  amount: 170000, escrow_status: 'payment_held', farmer_share: 153000,logistics_share: 8500, platform_share: 8500, payment_ref: 'ESC-DEMO-002', created_at: new Date(Date.now() - 1800000).toISOString() },
]
const DEMO_HISTORY = [
  { id: 'esc-3', crop: 'Alphonso Mango', farmer_name: 'Rajan Patel', trader_name: 'Vikram Shah',  amount: 54000,  escrow_status: 'released', logistics_share: 2700, approved_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 'esc-4', crop: 'Wheat',          farmer_name: 'Sunil Rao',   trader_name: 'Arjun Mehta', amount: 38000,  escrow_status: 'refunded', logistics_share: 0, rejection_reason: 'Quality did not match listing.', rejected_at: new Date(Date.now() - 2 * 86400000).toISOString() },
]

export default function EscrowDashboard() {
  const { user, isDemoUser } = useAuth()
  const [pending,  setPending]  = useState([])
  const [history,  setHistory]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [tab,      setTab]      = useState('pending')
  const [acting,   setActing]   = useState({})
  const [modal,    setModal]    = useState(null)
  const [reason,   setReason]   = useState('')

  const loadData = useCallback(async () => {
    if (isDemoUser) { setPending(DEMO_PENDING); setHistory(DEMO_HISTORY); setLoading(false); return }
    const uid = user?.supabaseId || user?.id
    if (!uid) return
    setLoading(true)
    try {
      const rows = await fetchlogisticsEscrow(uid)
      setPending(rows.filter(t => t.escrow_status === 'payment_held'))
      setHistory(rows.filter(t => ['released', 'refunded', 'failed'].includes(t.escrow_status)))
    } catch (err) {
      console.error('EscrowDashboard:', err.message)
    } finally {
      setLoading(false)
    }
  }, [user?.id, isDemoUser])

  useEffect(() => {
    loadData()
    const timer = setInterval(loadData, 10000)
    window.addEventListener('focus', loadData)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', loadData)
    }
  }, [loadData])

  async function handleApprove(txn) {
    const amt = Number(txn.amount || txn.total_amount || 0)
    const splits = calcSplits(amt)
    if (!window.confirm(
      `✅ Release ${formatINR(amt)} to farmer?\n\n` +
      `Farmer receives: ${formatINR(splits.farmerShare)}\n` +
      `Your commission: ${formatINR(splits.logisticsShare)}\n\n` +
      `This cannot be undone.`
    )) return

    setActing(a => ({ ...a, [txn.id]: 'approving' }))
    try {
      const uid = user?.supabaseId || user?.id
      await releaseFunds({ transaction: txn, logisticsId: uid })
      setPending(p => p.filter(t => t.id !== txn.id))
      setHistory(h => [{ ...txn, escrow_status: 'released', logistics_share: splits.logisticsShare, approved_at: new Date().toISOString() }, ...h])
      alert(`✅ Done! Farmer receives ${formatINR(splits.farmerShare)} · Your commission: ${formatINR(splits.logisticsShare)}`)
    } catch (err) {
      alert(`Error: ${err.message}`)
    } finally {
      setActing(a => { const n = { ...a }; delete n[txn.id]; return n })
    }
  }

  async function handleRejectConfirm() {
    if (!modal) return
    const txn  = modal
    const note = reason.trim() || 'Quality did not meet listing standards.'
    setModal(null)
    setActing(a => ({ ...a, [txn.id]: 'rejecting' }))
    try {
      const uid = user?.supabaseId || user?.id
      await rejectAndRefund({ transaction: txn, logisticsId: uid, reason: note })
      setPending(p => p.filter(t => t.id !== txn.id))
      setHistory(h => [{ ...txn, escrow_status: 'refunded', rejection_reason: note, rejected_at: new Date().toISOString() }, ...h])
      alert(`↩️ Refund of ${formatINR(txn.amount || txn.total_amount)} will be returned to the trader.`)
    } catch (err) {
      alert(`Error: ${err.message}`)
    } finally {
      setActing(a => { const n = { ...a }; delete n[txn.id]; return n })
      setReason('')
    }
  }

  const totalCommission = history
    .filter(t => t.escrow_status === 'released')
    .reduce((s, t) => s + Number(t.logistics_share || 0), 0)

  return (
    <div className="anim-fadeIn">

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 900, color: '#111' }}>Escrow Dashboard</h2>
        <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>
          Review deliveries and release funds from Supabase escrow
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { icon: '🔒', label: 'Awaiting Review',  val: pending.length,                                              color: '#7c3aed' },
          { icon: '✅', label: 'Approved',           val: history.filter(t => t.escrow_status === 'released').length, color: '#16a34a' },
          { icon: '↩️', label: 'Refunded',           val: history.filter(t => t.escrow_status === 'refunded').length, color: '#6b7280' },
          { icon: '💰', label: 'Commission Earned', val: formatINR(totalCommission),                                  color: '#f4a025' },
        ].map(s => (
          <div key={s.label} style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: 30, marginBottom: 8 }}>{s.icon}</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 22, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginTop: 3 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, alignItems: 'center' }}>
        {[
          ['pending', `🔒 Pending (${pending.length})`],
          ['history', `📋 History (${history.length})`],
        ].map(([t, lbl]) => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: '10px 20px', borderRadius: 11, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 14, background: tab === t ? '#7c3aed' : '#f3f4f6', color: tab === t ? '#fff' : '#374151', transition: 'all 0.15s' }}>
            {lbl}
          </button>
        ))}
        <button onClick={loadData}
          style={{ marginLeft: 'auto', padding: '10px 16px', borderRadius: 11, border: '1.5px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          ↻ Refresh
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#9ca3af' }}>Loading…</div>
      ) : tab === 'pending' ? (
        pending.length === 0
          ? <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
              <EmptyState icon="🔒" title="No pending escrow transactions"
                description="When traders confirm payment, their held funds will appear here for review." />
            </div>
          : pending.map(txn => (
              <PendingCard key={txn.id} txn={txn}
                acting={acting[txn.id]}
                onApprove={() => handleApprove(txn)}
                onReject={() => { setModal(txn); setReason('') }}
              />
            ))
      ) : (
        history.length === 0
          ? <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
              <EmptyState icon="📋" title="No history yet"
                description="Approved and refunded transactions appear here." />
            </div>
          : history.map(txn => <HistoryRow key={txn.id} txn={txn} />)
      )}

      {/* Rejection modal */}
      {modal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          onClick={() => setModal(null)}>
          <div style={{ background: '#fff', borderRadius: 20, padding: '30px 32px', width: '100%', maxWidth: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.25)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 21, marginBottom: 6 }}>❌ Reject & Refund</div>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 16 }}>
              <strong>{modal.crop}</strong> · {formatINR(modal.amount || modal.total_amount)}
            </div>
            <div style={{ background: 'rgba(220,38,38,0.07)', border: '1px solid rgba(220,38,38,0.20)', borderRadius: 10, padding: '11px 15px', fontSize: 13, color: '#dc2626', marginBottom: 20, lineHeight: 1.6 }}>
              ⚠️ This issues a <strong>full refund</strong> to the trader. <strong>Cannot be undone.</strong>
            </div>
            <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 8, color: '#374151' }}>
              Rejection reason <span style={{ color: '#9ca3af', fontWeight: 400 }}>(required)</span>
            </label>
            <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
              placeholder="e.g. Grade A listed but Grade C delivered. Quality does not meet standards."
              style={{ width: '100%', padding: '10px 13px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical', marginBottom: 22 }} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setModal(null)}
                style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid #e5e7eb', background: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>
                Cancel
              </button>
              <button onClick={handleRejectConfirm} disabled={!reason.trim()}
                style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: reason.trim() ? 'linear-gradient(135deg,#dc2626,#b91c1c)' : '#e5e7eb', color: reason.trim() ? '#fff' : '#9ca3af', fontWeight: 700, fontSize: 14, cursor: reason.trim() ? 'pointer' : 'not-allowed' }}>
                ↩️ Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function PendingCard({ txn, acting, onApprove, onReject }) {
  const amt    = Number(txn.amount || txn.total_amount || 0)
  const splits = calcSplits(amt)
  const busy   = !!acting

  return (
    <div style={{ background: '#fff', borderRadius: 18, padding: '24px 26px', marginBottom: 18, border: '2px solid #fbbf24', boxShadow: '0 4px 20px rgba(251,191,36,0.14)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 20, marginBottom: 5 }}>
            {txn.crop || 'Produce'}
          </div>
          <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 3 }}>
            🌾 <strong>{txn.farmer_name || '—'}</strong> → 🛒 <strong>{txn.trader_name || '—'}</strong>
          </div>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>{formatDate(txn.created_at)}</div>
          {txn.payment_ref && (
            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 3 }}>
              Ref: <code style={{ background: '#f0fdf4', padding: '1px 6px', borderRadius: 4, color: '#166534' }}>{txn.payment_ref}</code>
            </div>
          )}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 28, color: '#111' }}>{formatINR(amt)}</div>
          <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>held in escrow</div>
        </div>
      </div>

      {/* Distribution breakdown */}
      <div style={{ background: '#fffbeb', borderRadius: 13, padding: '16px 18px', marginBottom: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
          Distribution on Approval
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
          {[
            { label: '🌾 Farmer',   pct: splits.farmerPct,   amt: splits.farmerShare,   color: '#16a34a', bg: '#f0fdf4' },
            { label: '🚛 You',      pct: splits.logisticsPct, amt: splits.logisticsShare, color: '#7c3aed', bg: '#faf5ff' },
            { label: '🏢 Platform', pct: splits.platformPct, amt: splits.platformShare, color: '#6b7280', bg: '#f9fafb' },
          ].map(c => (
            <div key={c.label} style={{ textAlign: 'center', background: c.bg, borderRadius: 11, padding: '13px 8px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: 11, color: '#6b7280', marginBottom: 6 }}>{c.label} ({c.pct}%)</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 16, color: c.color }}>{formatINR(c.amt)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={onReject} disabled={busy}
          style={{ flex: 1, padding: '13px', borderRadius: 13, border: '2px solid rgba(220,38,38,0.30)', background: 'rgba(220,38,38,0.06)', color: '#dc2626', fontWeight: 700, fontSize: 14, cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}>
          {acting === 'rejecting' ? '⏳ Processing…' : '❌ Reject & Refund'}
        </button>
        <button onClick={onApprove} disabled={busy}
          style={{ flex: 2, padding: '13px', borderRadius: 13, border: 'none', background: busy ? '#e5e7eb' : 'linear-gradient(135deg,#16a34a,#15803d)', color: busy ? '#9ca3af' : '#fff', fontWeight: 800, fontSize: 15, cursor: busy ? 'not-allowed' : 'pointer', boxShadow: busy ? 'none' : '0 4px 14px rgba(22,163,74,0.30)' }}>
          {acting === 'approving' ? '⏳ Releasing…' : '✅ Approve & Release Funds'}
        </button>
      </div>
    </div>
  )
}

function HistoryRow({ txn }) {
  const released = txn.escrow_status === 'released'
  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '16px 22px', marginBottom: 10, border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 16 }}>
      <span style={{ fontSize: 26, flexShrink: 0 }}>{released ? '✅' : '↩️'}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{txn.crop || '—'}</div>
        <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
          {txn.farmer_name || '—'} → {txn.trader_name || '—'}
          {txn.rejection_reason && <em style={{ color: '#dc2626' }}> · "{txn.rejection_reason}"</em>}
        </div>
        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
          {released ? formatDate(txn.approved_at) : formatDate(txn.rejected_at)}
        </div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, color: released ? '#7c3aed' : '#6b7280' }}>
          {released ? `+${formatINR(txn.logistics_share || 0)}` : '—'}
        </div>
        <div style={{ fontSize: 11, color: '#9ca3af' }}>
          {released ? 'your commission' : 'refunded'}
        </div>
      </div>
      <EscrowStatusBadge status={txn.escrow_status} />
    </div>
  )
}
