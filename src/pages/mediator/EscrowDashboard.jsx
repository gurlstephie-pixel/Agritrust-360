// src/pages/mediator/EscrowDashboard.jsx
import { useEffect, useState } from 'react'
import { escrowAPI } from '../../lib/api.js'
import { formatINR } from '../../lib/utils.js'
import StripeOnboardingBanner from '../../components/stripe/StripeOnboardingBanner.jsx'

export default function EscrowDashboard() {
  const [pending,  setPending]  = useState([])
  const [history,  setHistory]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [tab,      setTab]      = useState('pending')
  const [acting,   setActing]   = useState({}) // { [txnId]: 'approving'|'rejecting' }
  const [rejectModal, setRejectModal] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [p, h] = await Promise.all([escrowAPI.pending(), escrowAPI.history()])
      setPending(p)
      setHistory(h)
    } catch (err) {
      console.error('EscrowDashboard fetch error:', err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleApprove(txn) {
    if (!confirm(`Approve and release ₹${txn.amount || txn.total_amount} to farmer and mediator?`)) return
    setActing(a => ({ ...a, [txn.id]: 'approving' }))
    try {
      const result = await escrowAPI.approve(txn.id)
      alert(`✅ Funds released!\nFarmer: ₹${result.transfers.farmer.amount}\nYour commission: ₹${result.transfers.mediator.amount}`)
      fetchData()
    } catch (err) {
      alert(`❌ Approval failed: ${err.message}`)
    } finally {
      setActing(a => { const n={...a}; delete n[txn.id]; return n })
    }
  }

  async function handleRejectConfirm() {
    if (!rejectModal) return
    const txn = rejectModal
    setActing(a => ({ ...a, [txn.id]: 'rejecting' }))
    setRejectModal(null)
    try {
      const result = await escrowAPI.reject(txn.id, rejectReason || 'Quality rejected by mediator')
      alert(`↩️ Refund of ₹${result.amount} issued to trader.`)
      fetchData()
    } catch (err) {
      alert(`❌ Rejection failed: ${err.message}`)
    } finally {
      setActing(a => { const n={...a}; delete n[txn.id]; return n })
      setRejectReason('')
    }
  }

  const totalCommissionEarned = history
    .filter(t => t.escrow_status === 'released')
    .reduce((s, t) => s + (t.mediator_share || 0), 0)

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>

      {/* Stripe onboarding banner */}
      <StripeOnboardingBanner />

      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 900, color: '#111' }}>
          Escrow Dashboard
        </h2>
        <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>
          Review deliveries and release payments
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 28 }}>
        {[
          { icon: '⏳', label: 'Awaiting Review',  value: pending.length,    color: '#f4a025' },
          { icon: '✅', label: 'Approved',          value: history.filter(t => t.escrow_status === 'released').length, color: '#16a34a' },
          { icon: '💰', label: 'Commission Earned', value: formatINR(totalCommissionEarned), color: '#7c3aed' },
        ].map(s => (
          <div key={s.label} style={{ background: '#fff', borderRadius: 16, padding: '20px 22px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: 32, marginBottom: 10 }}>{s.icon}</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 24, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#374151', marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['pending', 'history'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{
              padding: '9px 20px', borderRadius: 10, fontSize: 14, fontWeight: 700,
              border: 'none', cursor: 'pointer',
              background: tab === t ? '#1a4d2e' : '#f3f4f6',
              color: tab === t ? '#fff' : '#374151',
            }}>
            {t === 'pending' ? `⏳ Pending (${pending.length})` : `📋 History (${history.length})`}
          </button>
        ))}
        <button onClick={fetchData} style={{ marginLeft: 'auto', padding: '9px 16px', borderRadius: 10, border: '1.5px solid #e5e7eb', background: '#fff', cursor: 'pointer', fontSize: 13 }}>
          ↻ Refresh
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200, color: '#9ca3af' }}>
          Loading escrow transactions…
        </div>
      ) : tab === 'pending' ? (
        pending.length === 0 ? (
          <EmptyEscrow message="No transactions awaiting your review." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {pending.map(txn => (
              <PendingCard
                key={txn.id}
                txn={txn}
                acting={acting[txn.id]}
                onApprove={() => handleApprove(txn)}
                onReject={() => { setRejectModal(txn); setRejectReason('') }}
              />
            ))}
          </div>
        )
      ) : (
        history.length === 0 ? (
          <EmptyEscrow message="No completed transactions yet." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {history.map(txn => <HistoryCard key={txn.id} txn={txn} />)}
          </div>
        )
      )}

      {/* Reject reason modal */}
      {rejectModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
          onClick={() => setRejectModal(null)}>
          <div style={{ background: '#fff', borderRadius: 20, padding: '28px 32px', width: '100%', maxWidth: 440 }}
            onClick={e => e.stopPropagation()}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 20, marginBottom: 8 }}>
              ❌ Reject Transaction
            </div>
            <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 20 }}>
              This will issue a <strong>full refund</strong> of {formatINR(rejectModal.amount || rejectModal.total_amount)} to the trader.
              This action cannot be undone.
            </div>
            <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 8 }}>Reason for rejection</label>
            <textarea
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              placeholder="e.g. Quality does not match listing description…"
              rows={3}
              style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #e5e7eb', borderRadius: 10, fontSize: 14, resize: 'vertical', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', marginBottom: 20 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setRejectModal(null)}
                style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid #e5e7eb', background: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={handleRejectConfirm}
                style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#dc2626,#b91c1c)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                ↩️ Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes fadeIn { from { opacity:0;transform:translateY(12px) } to { opacity:1;transform:translateY(0) } }`}</style>
    </div>
  )
}

// ── Sub-components

function PendingCard({ txn, acting, onApprove, onReject }) {
  const amount     = txn.amount || txn.total_amount || 0
  const farmerAmt  = txn.farmer_share  || amount * 0.90
  const medAmt     = txn.mediator_share || amount * 0.05
  const platAmt    = txn.platform_share || amount * 0.05
  const isActing   = !!acting

  return (
    <div style={{ background: '#fff', borderRadius: 16, padding: '22px 24px', border: '1.5px solid #fbbf24', boxShadow: '0 2px 12px rgba(251,191,36,0.15)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>
            {txn.crop || txn.listing_crop || 'Produce'}
          </div>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>
            Farmer: <strong>{txn.farmer?.name || txn.farmer_name || '—'}</strong>
            {' · '}
            Trader: <strong>{txn.trader?.name || txn.trader_name || '—'}</strong>
          </div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
            {txn.farmer?.location || ''} · ID: {txn.id.slice(0, 8)}…
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 24, color: '#1a4d2e' }}>
            {formatINR(amount)}
          </div>
          <div style={{ fontSize: 11, color: '#9ca3af' }}>total held in escrow</div>
        </div>
      </div>

      {/* Commission breakdown */}
      <div style={{ background: '#f9fafb', borderRadius: 12, padding: '14px 16px', marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
          If Approved — Distribution
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
          {[
            { label: '🌾 Farmer', pct: txn.farmer_percentage || 90,   amt: farmerAmt, color: '#16a34a' },
            { label: '🚛 You',    pct: txn.mediator_percentage || 5,  amt: medAmt,    color: '#7c3aed' },
            { label: '🏢 Platform', pct: txn.platform_percentage || 5, amt: platAmt, color: '#6b7280' },
          ].map(c => (
            <div key={c.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>{c.label} ({c.pct}%)</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: c.color }}>{formatINR(c.amt)}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={onReject} disabled={isActing}
          style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid rgba(220,38,38,0.3)', background: 'rgba(220,38,38,0.06)', color: '#dc2626', fontWeight: 700, fontSize: 14, cursor: isActing ? 'not-allowed' : 'pointer', opacity: isActing ? 0.6 : 1 }}>
          {acting === 'rejecting' ? '⏳ Processing…' : '❌ Reject & Refund'}
        </button>
        <button onClick={onApprove} disabled={isActing}
          style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: isActing ? '#9ca3af' : 'linear-gradient(135deg,#16a34a,#15803d)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: isActing ? 'not-allowed' : 'pointer' }}>
          {acting === 'approving' ? '⏳ Releasing Funds…' : '✅ Approve & Release Funds'}
        </button>
      </div>
    </div>
  )
}

function HistoryCard({ txn }) {
  const amount   = txn.amount || txn.total_amount || 0
  const released = txn.escrow_status === 'released'
  const refunded = txn.escrow_status === 'refunded'

  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: '16px 20px', border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ fontSize: 28 }}>{released ? '✅' : '↩️'}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>{txn.crop || txn.listing_crop || 'Produce'}</div>
        <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
          {released ? `Approved ${new Date(txn.approved_at).toLocaleDateString('en-IN')}` : `Refunded ${txn.rejected_at ? new Date(txn.rejected_at).toLocaleDateString('en-IN') : ''}`}
          {txn.rejection_reason && ` · "${txn.rejection_reason}"`}
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: released ? '#16a34a' : '#6b7280' }}>
          {released ? `+${formatINR(txn.mediator_share || 0)}` : formatINR(amount)}
        </div>
        <div style={{ fontSize: 11, color: '#9ca3af' }}>{released ? 'your commission' : 'refunded'}</div>
      </div>
    </div>
  )
}

function EmptyEscrow({ message }) {
  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb', padding: '60px 20px', textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
      <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>No Escrow Transactions</div>
      <div style={{ fontSize: 14, color: '#6b7280', marginTop: 8 }}>{message}</div>
    </div>
  )
}

// ================================================================
// FILE LOCATION: src/pages/mediator/EscrowDashboard.jsx
// ================================================================