// src/pages/trader/TraderOrders.jsx
// Uses pure Supabase escrow — no PayU, no Razorpay, no external redirect
import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { formatINR, formatDate } from '../../lib/utils.js'
import { fetchTraderOrders } from '../../services/escrowService.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import EscrowPayButton from '../../components/escrow/EscrowPayButton.jsx'
import EscrowStatusBadge from '../../components/escrow/EscrowStatusBadge.jsx'

const TIMELINE = [
  { key: 'bid_won',          label: 'Bid Won'           },
  { key: 'payment_held',     label: 'Held in Escrow'    },
  { key: 'logistics_assigned',label: 'logistics Assigned' },
  { key: 'in_transit',       label: 'In Transit'        },
  { key: 'delivered',        label: 'Delivered'         },
  { key: 'released',         label: 'Funds Released'    },
]

const STATUS_STEP = {
  pending: 0, bid_won: 1,
  payment_held: 2, logistics_assigned: 3,
  in_transit: 4, delivered: 5,
  settled: 6, released: 6,
}

const DEMO_ORDERS = [
  {
    id: 'txn-1', crop: 'Organic Tomatoes', farmer_name: 'Rajan Patel',
    logistics_name: 'Priya Sharma', amount: 29000,
    escrow_status: 'payment_held', status: 'logistics_assigned',
    farmer_share: 26100, logistics_share: 1450, platform_share: 1450,
    payment_ref: 'ESC-DEMO-001',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'txn-2', crop: 'Basmati Rice', farmer_name: 'Rajan Patel',
    logistics_name: null, amount: 170000,
    escrow_status: 'pending', status: 'bid_won',
    farmer_share: 153000, logistics_share: 8500, platform_share: 8500,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'txn-3', crop: 'Alphonso Mango', farmer_name: 'Rajan Patel',
    logistics_name: 'Priya Sharma', amount: 54000,
    escrow_status: 'released', status: 'settled',
    farmer_share: 48600, logistics_share: 2700, platform_share: 2700,
    payment_ref: 'ESC-DEMO-002',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
]

export default function TraderOrders() {
  const { user, isDemoUser } = useAuth()
  const [txns,    setTxns]   = useState([])
  const [loading, setLoading] = useState(true)

  const loadOrders = useCallback(async () => {
    if (isDemoUser) { setTxns(DEMO_ORDERS); setLoading(false); return }
    const uid = user?.supabaseId || user?.id
    if (!uid) return
    setLoading(true)
    try {
      const data = await fetchTraderOrders(uid)
      setTxns(data)
    } catch (err) {
      console.error('TraderOrders:', err.message)
    } finally {
      setLoading(false)
    }
  }, [user?.id, isDemoUser])

  useEffect(() => { loadOrders() }, [loadOrders])

  const pendingCount = txns.filter(t => t.escrow_status === 'pending').length

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, flexDirection: 'column', gap: 12, color: '#9ca3af' }}>
      <div style={{ fontSize: 36 }}>📦</div>
      <div style={{ fontWeight: 600 }}>Loading orders…</div>
    </div>
  )

  return (
    <div className="anim-fadeIn">

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 900, color: '#111' }}>
          My Orders
        </h2>
        <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>
          {txns.length === 0
            ? 'No orders yet'
            : `${txns.length} order${txns.length !== 1 ? 's' : ''}${pendingCount > 0 ? ` · ${pendingCount} awaiting escrow` : ''}`}
        </p>
      </div>

      {/* Escrow info banner */}
      <div style={{ background: 'rgba(26,77,46,0.07)', border: '1px solid rgba(26,77,46,0.18)', borderRadius: 13, padding: '13px 18px', marginBottom: 24, fontSize: 13, color: '#1a4d2e', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <span style={{ fontSize: 20, flexShrink: 0 }}>🔒</span>
        <span>
          <strong>Supabase Escrow-Protected Payments:</strong> Your payment is locked
          securely until the logistics confirms delivery. Split: Farmer <strong>90%</strong> ·
          logistics <strong>5%</strong> · Platform <strong>5%</strong>.
        </span>
      </div>

      {txns.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e5e7eb' }}>
          <EmptyState icon="📦" title="No orders yet"
            description="Win a bid and your escrow-protected orders will appear here." />
        </div>
      ) : (
        txns.map(t => {
          const amt      = Number(t.amount || t.total_amount || 0)
          const step     = STATUS_STEP[t.status] || 0
          const escrowSt = t.escrow_status || 'pending'
          const fShare   = t.farmer_share   || +(amt * 0.90).toFixed(2)
          const mShare   = t.logistics_share || +(amt * 0.05).toFixed(2)
          const pShare   = t.platform_share || +(amt * 0.05).toFixed(2)

          return (
            <div key={t.id} style={{ background: '#fff', borderRadius: 18, padding: '24px 26px', marginBottom: 20, border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>

              {/* Card header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
                <div>
                  <h3 style={{ fontFamily: "'Syne',sans-serif", fontSize: 20, fontWeight: 900, color: '#111', marginBottom: 5 }}>
                    {t.crop || t.listing_crop || 'Produce'}
                  </h3>
                  <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 3 }}>
                    Farmer: <strong>{t.farmer_name || t.listings?.farmer_name || '—'}</strong>
                    {t.logistics_name && <> · logistics: <strong>{t.logistics_name}</strong></>}
                  </p>
                  <p style={{ fontSize: 12, color: '#9ca3af' }}>{formatDate(t.created_at)}</p>
                  {t.payment_ref && (
                    <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                      Ref: <code style={{ background: '#f0fdf4', padding: '1px 7px', borderRadius: 4, color: '#166534' }}>{t.payment_ref}</code>
                    </p>
                  )}
                </div>
                <EscrowStatusBadge status={escrowSt} size="lg" />
              </div>

              {/* Amount breakdown */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10, marginBottom: 20 }}>
                {[
                  { label: 'Total',           val: formatINR(amt),    color: '#111',    bg: '#f9fafb'                 },
                  { label: '🌾 Farmer (90%)',  val: formatINR(fShare), color: '#16a34a', bg: 'rgba(22,163,74,0.06)'   },
                  { label: '🚛 logistics (5%)', val: formatINR(mShare), color: '#7c3aed', bg: 'rgba(124,58,237,0.06)'  },
                  { label: '🏢 Platform (5%)', val: formatINR(pShare), color: '#6b7280', bg: 'rgba(107,114,128,0.06)' },
                ].map(c => (
                  <div key={c.label} style={{ background: c.bg, borderRadius: 11, padding: '13px 14px', border: '1px solid #e5e7eb' }}>
                    <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 5 }}>{c.label}</div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, color: c.color }}>{c.val}</div>
                  </div>
                ))}
              </div>

              {/* Escrow pay button — hides once payment_held */}
              <EscrowPayButton
                transaction={t}
                onPaymentSuccess={() => setTimeout(loadOrders, 800)}
              />

              {/* Rejection reason */}
              {escrowSt === 'refunded' && t.rejection_reason && (
                <div style={{ background: 'rgba(220,38,38,0.06)', border: '1px solid rgba(220,38,38,0.18)', borderRadius: 10, padding: '10px 14px', fontSize: 13, color: '#dc2626', marginTop: 14 }}>
                  <strong>Rejection reason:</strong> {t.rejection_reason}
                </div>
              )}

              {/* Timeline */}
              <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 18, marginTop: 20 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
                  Order Timeline
                </div>
                <div>
                  {TIMELINE.map((s, i) => {
                    const done    = i < step
                    const current = i === step - 1
                    return (
                      <div key={s.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, paddingBottom: i < TIMELINE.length - 1 ? 16 : 0 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                          <div style={{ width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: done ? '#1a4d2e' : current ? 'rgba(26,77,46,0.12)' : '#e5e7eb', color: done ? '#fff' : current ? '#1a4d2e' : '#9ca3af' }}>
                            {done ? '✓' : i + 1}
                          </div>
                          {i < TIMELINE.length - 1 && (
                            <div style={{ width: 2, height: 16, background: done ? '#1a4d2e' : '#e5e7eb', marginTop: 3 }} />
                          )}
                        </div>
                        <div style={{ paddingTop: 3 }}>
                          <div style={{ fontSize: 13, fontWeight: done ? 700 : 500, color: done ? '#111' : '#9ca3af' }}>
                            {s.label}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

            </div>
          )
        })
      )}
    </div>
  )
}
