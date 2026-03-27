// src/pages/farmer/FarmerPayments.jsx
// Supabase escrow — shows farmer's share per transaction
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import { fetchFarmerPayments } from '../../services/escrowService.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import EscrowStatusBadge from '../../components/escrow/EscrowStatusBadge.jsx'

const DEMO_TXNS = [
  { id: 'fp-1', crop: 'Organic Tomatoes', trader_name: 'Arjun Mehta', amount: 29000,  escrow_status: 'released',     farmer_share: 26100,  payment_ref: 'ESC-DEMO-001', created_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 'fp-2', crop: 'Basmati Rice',     trader_name: 'Sneha Gupta', amount: 170000, escrow_status: 'payment_held', farmer_share: 153000, payment_ref: 'ESC-DEMO-002', created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 'fp-3', crop: 'Alphonso Mango',   trader_name: 'Vikram Shah', amount: 54000,  escrow_status: 'pending',      farmer_share: 48600,  payment_ref: null,           created_at: new Date(Date.now() - 7200000).toISOString() },
]

export default function FarmerPayments() {
  const { user, isDemoUser } = useAuth()
  const [txns,    setTxns]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemoUser) { setTxns(DEMO_TXNS); setLoading(false); return }
    const uid = user?.supabaseId || user?.id
    if (!uid) return
    setLoading(true)
    fetchFarmerPayments(uid)
      .then(data => setTxns(data))
      .catch(err  => console.error('FarmerPayments:', err.message))
      .finally(()  => setLoading(false))
  }, [user?.id, isDemoUser])

  const totalReleased = txns
    .filter(t => t.escrow_status === 'released')
    .reduce((s, t) => s + Number(t.farmer_share || 0), 0)

  const totalHeld = txns
    .filter(t => t.escrow_status === 'payment_held')
    .reduce((s, t) => s + Number(t.farmer_share || (Number(t.amount) * 0.9)), 0)

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: '#9ca3af' }}>
      Loading payments…
    </div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 900, color: '#111' }}>Payments</h2>
        <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Your 90% share from escrow-protected crop sales</p>
      </div>

      {/* Hero */}
      <div style={{ background: 'linear-gradient(135deg,#1a4d2e,#2d7a4f)', borderRadius: 20, padding: '28px 32px', marginBottom: 20, color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 13, opacity: 0.70, marginBottom: 6 }}>Total Earned (Released)</div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 38, fontWeight: 900 }}>{formatINR(totalReleased)}</div>
          <div style={{ fontSize: 13, opacity: 0.55, marginTop: 6 }}>Your 90% share after logistics releases funds</div>
        </div>
        {totalHeld > 0 && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, opacity: 0.65, marginBottom: 4 }}>Held in Escrow</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 28, fontWeight: 800, color: '#fbbf24' }}>{formatINR(totalHeld)}</div>
            <div style={{ fontSize: 11, opacity: 0.55, marginTop: 3 }}>Pending logistics approval</div>
          </div>
        )}
      </div>

      {/* How it works */}
      <div style={{ background: 'rgba(26,77,46,0.07)', border: '1px solid rgba(26,77,46,0.18)', borderRadius: 12, padding: '13px 18px', marginBottom: 20, fontSize: 13, color: '#1a4d2e', display: 'flex', gap: 10 }}>
        <span style={{ fontSize: 18, flexShrink: 0 }}>ℹ️</span>
        <span>
          <strong>Supabase Escrow Flow:</strong> Trader locks funds → logistics verifies delivery →
          <strong> You receive 90%</strong> of the sale price automatically. logistics earns 5%, platform 5%.
        </span>
      </div>

      {txns.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
          <EmptyState icon="💰" title="No payments yet"
            description="Payments appear here once buyers lock funds in escrow." />
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          {/* Table header */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 1fr 1.2fr 1fr 1.2fr', gap: 12, padding: '11px 22px', background: '#f9fafb', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#9ca3af', textTransform: 'uppercase' }}>
            <span>Crop</span>
            <span>Trader</span>
            <span>Sale Total</span>
            <span>Your Share (90%)</span>
            <span>Date</span>
            <span>Status</span>
          </div>

          {txns.map((t, i) => {
            const amt    = Number(t.amount || t.total_amount || 0)
            const myAmt  = Number(t.farmer_share || (amt * 0.90).toFixed(2))
            const isGood = t.escrow_status === 'released'
            return (
              <div key={t.id} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1.2fr 1fr 1.2fr 1fr 1.2fr', gap: 12, padding: '15px 22px', borderTop: i === 0 ? 'none' : '1px solid #f3f4f6', alignItems: 'center', fontSize: 14 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{t.crop || t.listing_crop || '—'}</div>
                  {t.payment_ref && <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 2 }}>{t.payment_ref}</div>}
                </div>
                <span style={{ color: '#6b7280', fontSize: 13 }}>{t.trader_name || '—'}</span>
                <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>{formatINR(amt)}</span>
                <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, color: isGood ? '#16a34a' : t.escrow_status === 'refunded' ? '#dc2626' : '#9ca3af' }}>
                  {t.escrow_status === 'refunded' ? '—' : formatINR(myAmt)}
                </span>
                <span style={{ fontSize: 12, color: '#9ca3af' }}>{formatDate(t.created_at)}</span>
                <EscrowStatusBadge status={t.escrow_status || 'pending'} />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}