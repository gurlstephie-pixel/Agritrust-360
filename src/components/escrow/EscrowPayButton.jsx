// src/components/escrow/EscrowPayButton.jsx
// ================================================================
// Replaces PayUPayButton — no external payment gateway.
// Trader clicks → Supabase sets escrow_status = 'payment_held'
// instantly. No redirect, no external site, no downtime risk.
//
// REPLACE: src/components/escrow/PayUPayButton.jsx  with this file
// ================================================================
import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { holdInEscrow, calcSplits } from '../../services/escrowService.js'
import { formatINR } from '../../lib/utils.js'

const PAID_STATUSES = ['payment_held', 'released', 'refunded', 'logistics_reviewing']

export default function EscrowPayButton({ transaction, onPaymentSuccess }) {
  const { user }            = useAuth()
  const [stage, setStage]   = useState('idle')   // idle | preview | processing | done | error
  const [errMsg, setErrMsg] = useState('')
  const [ref,    setRef]    = useState('')

  const totalINR = Number(transaction?.amount || transaction?.total_amount || 0)
  const splits   = totalINR ? calcSplits(totalINR) : null
  const isPaid   = PAID_STATUSES.includes(transaction?.escrow_status)

  if (isPaid || !totalINR) return null

  async function handleConfirm() {
    setStage('processing')
    setErrMsg('')
    try {
      const result = await holdInEscrow({ transaction, traderUser: user })
      setRef(result.ref || '')
      setStage('done')
      onPaymentSuccess?.(result)
    } catch (err) {
      setErrMsg(err.message || 'Could not hold funds. Please try again.')
      setStage('error')
    }
  }

  // ── Done
  if (stage === 'done') return (
    <div style={{ background: 'rgba(22,163,74,0.09)', border: '1.5px solid rgba(22,163,74,0.28)', borderRadius: 14, padding: '16px 20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <span style={{ fontSize: 24 }}>✅</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, color: '#15803d' }}>Payment Held in Escrow!</div>
          <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>
            Funds are locked securely. Awaiting logistics verification.
          </div>
        </div>
      </div>
      {ref && (
        <div style={{ fontSize: 11, color: '#6b7280', marginTop: 6 }}>
          Reference: <code style={{ background: '#f0fdf4', padding: '2px 8px', borderRadius: 5, color: '#166534', fontWeight: 700 }}>{ref}</code>
        </div>
      )}
    </div>
  )

  return (
    <div>
      {/* ── Idle: main button */}
      {stage === 'idle' && (
        <div>
          <button
            onClick={() => setStage('preview')}
            style={{ width: '100%', padding: '14px', borderRadius: 13, border: 'none', background: 'linear-gradient(135deg,#1a4d2e,#2d7a4f)', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 4px 16px rgba(26,77,46,0.28)', transition: 'transform 0.15s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}>
            🔒 Hold {formatINR(totalINR)} in Escrow
          </button>
          <p style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', marginTop: 7 }}>
            Funds locked until logistics confirms delivery
          </p>
        </div>
      )}

      {/* ── Preview: breakdown + confirmation */}
      {stage === 'preview' && splits && (
        <div style={{ background: '#f9fafb', border: '1.5px solid #e5e7eb', borderRadius: 16, padding: '22px 24px' }}>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <span style={{ fontSize: 28 }}>🔒</span>
            <div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: '#111' }}>Escrow Payment Breakdown</div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>Funds are held securely in Supabase escrow</div>
            </div>
          </div>

          {/* Splits */}
          {[
            { label: '🌾 Farmer receives',  pct: splits.farmerPct,   amt: splits.farmerShare,   color: '#16a34a', bg: '#f0fdf4' },
            { label: '🚛 logistics earns',   pct: splits.logisticsPct, amt: splits.logisticsShare, color: '#7c3aed', bg: '#faf5ff' },
            { label: '🏢 Platform fee',     pct: splits.platformPct, amt: splits.platformShare, color: '#6b7280', bg: '#f9fafb' },
          ].map(r => (
            <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: r.bg, borderRadius: 10, padding: '11px 14px', marginBottom: 8, border: '1px solid #e5e7eb' }}>
              <span style={{ fontSize: 13, color: '#374151' }}>
                {r.label} <span style={{ color: '#9ca3af' }}>({r.pct}%)</span>
              </span>
              <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, color: r.color }}>
                {formatINR(r.amt)}
              </span>
            </div>
          ))}

          {/* Total */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0 4px', borderTop: '2px solid #e5e7eb', marginTop: 8 }}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>Total held in escrow</span>
            <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 22, color: '#1a4d2e' }}>
              {formatINR(totalINR)}
            </span>
          </div>

          {/* How it works */}
          <div style={{ background: 'rgba(41,128,185,0.07)', border: '1px solid rgba(41,128,185,0.18)', borderRadius: 11, padding: '12px 15px', margin: '16px 0', fontSize: 12, color: '#1e5f8a', lineHeight: 1.7 }}>
            <div style={{ fontWeight: 700, marginBottom: 5 }}>🔒 How escrow works:</div>
            <div>1️⃣ You confirm → funds marked as <strong>held in escrow</strong></div>
            <div>2️⃣ logistics verifies the delivery physically</div>
            <div>3️⃣ logistics approves → farmer receives <strong>90%</strong></div>
            <div>4️⃣ logistics rejects → you get a <strong>full refund</strong></div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button
              onClick={() => setStage('idle')}
              style={{ flex: 1, padding: '12px', borderRadius: 12, border: '1.5px solid #e5e7eb', background: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14, color: '#374151' }}>
              Back
            </button>
            <button
              onClick={handleConfirm}
              style={{ flex: 2, padding: '12px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#1a4d2e,#2d7a4f)', color: '#fff', fontWeight: 800, fontSize: 15, cursor: 'pointer', boxShadow: '0 4px 14px rgba(26,77,46,0.28)' }}>
              ✅ Confirm & Lock in Escrow
            </button>
          </div>

          <div style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', marginTop: 10 }}>
            🔐 Secured by Supabase · AgriTrust 360
          </div>
        </div>
      )}

      {/* ── Processing */}
      {stage === 'processing' && (
        <div style={{ background: '#f9fafb', border: '1.5px solid #e5e7eb', borderRadius: 12, padding: '22px', textAlign: 'center' }}>
          <div style={{ width: 30, height: 30, border: '3px solid #e5e7eb', borderTopColor: '#1a4d2e', borderRadius: '50%', animation: 'escSpin 0.8s linear infinite', margin: '0 auto 14px' }} />
          <div style={{ fontWeight: 700, fontSize: 14, color: '#374151' }}>Locking funds in escrow…</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>Please wait, do not close this tab</div>
          <style>{`@keyframes escSpin { to { transform: rotate(360deg) } }`}</style>
        </div>
      )}

      {/* ── Error */}
      {stage === 'error' && (
        <div style={{ background: 'rgba(220,38,38,0.06)', border: '1.5px solid rgba(220,38,38,0.22)', borderRadius: 12, padding: '16px 18px' }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: '#dc2626', marginBottom: 6 }}>⚠️ Escrow Error</div>
          <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 14 }}>{errMsg}</div>
          <button
            onClick={() => setStage('idle')}
            style={{ padding: '9px 18px', borderRadius: 8, border: 'none', background: '#1a4d2e', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
            Try Again
          </button>
        </div>
      )}
    </div>
  )
}