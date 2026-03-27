// src/pages/logistics/logisticsPayments.jsx
// Shows logistics's 5% commission from Supabase escrow transactions
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import { fetchlogisticsEscrow } from '../../services/escrowService.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import EscrowStatusBadge from '../../components/escrow/EscrowStatusBadge.jsx'

const DEMO_TXNS = [
  { id: 'mp-1', crop: 'Organic Tomatoes', farmer_name: 'Rajan Patel', trader_name: 'Arjun Mehta', amount: 29000,  logistics_share: 1450, escrow_status: 'released',     approved_at: new Date(Date.now() - 86400000).toISOString() },
  { id: 'mp-2', crop: 'Alphonso Mango',   farmer_name: 'Rajan Patel', trader_name: 'Vikram Shah',  amount: 54000,  logistics_share: 2700, escrow_status: 'released',     approved_at: new Date(Date.now() - 3 * 86400000).toISOString() },
  { id: 'mp-3', crop: 'Basmati Rice',     farmer_name: 'Rajan Patel', trader_name: 'Sneha Gupta',  amount: 170000, logistics_share: 8500, escrow_status: 'payment_held', created_at:  new Date(Date.now() - 3600000).toISOString() },
  { id: 'mp-4', crop: 'Wheat',            farmer_name: 'Sunil Rao',   trader_name: 'Arjun Mehta', amount: 38000,  logistics_share: 0,    escrow_status: 'refunded',     rejected_at: new Date(Date.now() - 2 * 86400000).toISOString() },
]

export default function logisticsPayments() {
  const { user, isDemoUser } = useAuth()
  const [txns,    setTxns]   = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemoUser) { setTxns(DEMO_TXNS); setLoading(false); return }
    const uid = user?.supabaseId || user?.id
    if (!uid) return

    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const data = await fetchlogisticsEscrow(uid)
        if (!cancelled) setTxns(data)
      } catch (err) {
        console.error('logisticsPayments:', err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    const timer = setInterval(load, 10000)
    window.addEventListener('focus', load)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [user?.id, user?.supabaseId, isDemoUser])

  const totalEarned  = txns.filter(t => t.escrow_status === 'released').reduce((s, t) => s + Number(t.logistics_share || 0), 0)
  const totalPending = txns.filter(t => t.escrow_status === 'payment_held').reduce((s, t) => s + Number(t.logistics_share || (Number(t.amount) * 0.05)), 0)

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: '#9ca3af' }}>
      Loading…
    </div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 900, color: '#111' }}>Commission Payments</h2>
        <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Your 5% commission from Supabase escrow transactions</p>
      </div>

      {/* Banner */}
      <div style={{ background: 'linear-gradient(135deg,#4c1d95,#7c3aed)', borderRadius: 20, padding: '28px 32px', marginBottom: 20, color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 13, opacity: 0.70, marginBottom: 6 }}>Total Commission Earned</div>
          <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 38, fontWeight: 900 }}>{formatINR(totalEarned)}</div>
          <div style={{ fontSize: 13, opacity: 0.55, marginTop: 6 }}>5% of all verified escrow transactions</div>
        </div>
        {totalPending > 0 && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 12, opacity: 0.65, marginBottom: 4 }}>Pending Approval</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 800, color: '#fbbf24' }}>{formatINR(totalPending)}</div>
            <div style={{ fontSize: 11, opacity: 0.55, marginTop: 3 }}>Go to Escrow Dashboard to release</div>
          </div>
        )}
      </div>

      {txns.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
          <EmptyState icon="💰" title="No commissions yet"
            description="Approve deliveries in Escrow Dashboard to earn your 5% commission." />
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1.2fr 1fr 1.2fr', gap: 12, padding: '11px 22px', background: '#f9fafb', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#9ca3af', textTransform: 'uppercase' }}>
            <span>Crop</span>
            <span>Farmer</span>
            <span>Sale Value</span>
            <span>Commission (5%)</span>
            <span>Date</span>
            <span>Status</span>
          </div>

          {txns.map((t, i) => {
            const amt    = Number(t.amount || t.total_amount || 0)
            const myAmt  = Number(t.logistics_share || (amt * 0.05).toFixed(2))
            const isGood = t.escrow_status === 'released'
            const date   = t.approved_at || t.rejected_at || t.created_at
            return (
              <div key={t.id} style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1.2fr 1fr 1.2fr', gap: 12, padding: '15px 22px', borderTop: i === 0 ? 'none' : '1px solid #f3f4f6', alignItems: 'center', fontSize: 14 }}>
                <span style={{ fontWeight: 700 }}>{t.crop || '—'}</span>
                <span style={{ color: '#6b7280', fontSize: 13 }}>{t.farmer_name || '—'}</span>
                <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700 }}>{formatINR(amt)}</span>
                <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, color: isGood ? '#7c3aed' : t.escrow_status === 'refunded' ? '#dc2626' : '#9ca3af' }}>
                  {t.escrow_status === 'refunded' ? '—' : formatINR(myAmt)}
                </span>
                <span style={{ fontSize: 12, color: '#9ca3af' }}>{formatDate(date)}</span>
                <EscrowStatusBadge status={t.escrow_status || 'pending'} />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
