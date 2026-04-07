// src/pages/shared/AIDemandForecast.jsx
// Add route in all 3 layouts: <Route path="ai-insights" element={<AIDemandForecast />} />
// Add to each Sidebar nav: { path: 'ai-insights', icon: '🤖', label: 'AI Insights' }
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { forecastDemand } from '../../lib/geminiService.js'
import { supabase } from '../../lib/supabase.js'

const HEALTH    = {
  Bullish: { icon: '🐂', color: '#16a34a', bg: 'rgba(22,163,74,0.08)', label: 'Bullish Market' },
  Neutral: { icon: '⚖️', color: '#f4a025', bg: 'rgba(244,160,37,0.08)', label: 'Neutral Market' },
  Bearish: { icon: '🐻', color: '#dc2626', bg: 'rgba(220,38,38,0.08)', label: 'Bearish Market' },
}
const DEMAND_CLR = { High: '#16a34a', Medium: '#f4a025', Low: '#dc2626' }
const TREND_ICON = { Rising: '📈', Stable: '➡️', Falling: '📉' }
const DEMAND_W   = { High: '88%', Medium: '52%', Low: '22%' }

export default function AIDemandForecast() {
  const { listings, userTransactions, user, isDemoUser } = useAuth()
  const [loading, setLoading] = useState(true)
  const [result,  setResult]  = useState(null)
  const [feed, setFeed] = useState([])
  const [error,   setError]   = useState('')
  const [ts,      setTs]      = useState('')

  const run = async () => {
    setLoading(true); setError('')
    try {
      const role = String(user?.role || '').toLowerCase()
      let source = role === 'logistics' && (!listings || listings.length === 0)
        ? (userTransactions || []).map(t => ({
            id: t.id,
            crop: t.crop || t.listing_crop || 'Produce',
            quantity_kg: t.quantity_kg || 0,
            bid_count: 0,
            status: t.escrow_status || t.status || 'pending',
            location: t.location || null,
          }))
        : (listings || [])

      // Best-effort: enrich bid_count/current_bid from bids table (works well for Farmer views).
      // For Trader/Logistics, this depends on your RLS policies.
      try {
        const ids = (source || []).map(l => l.id).filter(Boolean)
        if (supabase && ids.length > 0) {
          const { data: bids, error: bErr } = await supabase
            .from('bids')
            .select('listing_id,bid_amount')
            .in('listing_id', ids)

          if (!bErr && Array.isArray(bids) && bids.length > 0) {
            const stats = bids.reduce((acc, row) => {
              const key = row.listing_id
              if (!acc[key]) acc[key] = { count: 0, max: 0 }
              acc[key].count += 1
              const amt = Number(row.bid_amount || 0)
              if (amt > acc[key].max) acc[key].max = amt
              return acc
            }, {})

            source = (source || []).map(l => ({
              ...l,
              bid_count: stats[l.id]?.count ?? Number(l.bid_count || 0),
              current_bid: Math.max(Number(l.current_bid || 0), Number(stats[l.id]?.max || 0)),
            }))
          }
        }
      } catch {
        // ignore enrichment errors (RLS/permissions/etc)
      }

      setFeed(source || [])

      const data = await forecastDemand(source)
      setResult(data)
      setTs(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
    } catch (e) {
      setError(e.message?.includes('API_KEY') ? 'Add VITE_GEMINI_API_KEY to your .env file to enable AI insights.' : 'AI forecast unavailable. Try again.')
    } finally { setLoading(false) }
  }

  const role = String(user?.role || '').toLowerCase()
  const activeSource = (feed && feed.length > 0)
    ? feed
    : role === 'logistics' && (!listings || listings.length === 0)
      ? (userTransactions || []).map(t => ({
          id: t.id,
          status: t.escrow_status || t.status || 'pending',
          bid_count: 0,
          current_bid: t.total_amount || t.amount || 0,
        }))
      : (listings || [])

  const listingSignature = (activeSource || [])
    .map(l => `${l.id || ''}:${l.status || ''}:${l.bid_count || 0}:${l.current_bid || 0}`)
    .join('|')

  useEffect(() => {
    run()
    const t = setInterval(run, 15000)
    return () => clearInterval(t)
  }, [listingSignature])

  const h      = result ? (HEALTH[result.overallHealth] || HEALTH.Neutral) : null
  const activeStatuses = isDemoUser
    ? ['bidding', 'active', 'pending', 'payment_held', 'upcoming']
    : ['bidding', 'active', 'pending', 'payment_held']

  const active = (activeSource || []).filter(l => activeStatuses.includes(String(l.status || '').toLowerCase()))

  return (
    <div className="anim-fadeIn">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
            <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 900, color: 'var(--dark)', margin: 0 }}>AI Market Intelligence</h2>
            <span style={{ fontSize: 12, background: 'linear-gradient(135deg,#1a4d2e,#2d7a4f)', color: '#fff', padding: '4px 12px', borderRadius: 20, fontWeight: 700 }}>🤖 Gemini Powered</span>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>
            Real-time demand forecasting · Market trends · Trading opportunities
            {ts && <span style={{ marginLeft: 10, color: 'var(--primary)', fontWeight: 600 }}>· Updated {ts}</span>}
          </p>
        </div>
        <button onClick={run} disabled={loading}
          style={{ padding: '10px 20px', borderRadius: 12, border: 'none', background: loading ? '#e5e7eb' : 'var(--primary)', color: loading ? '#9ca3af' : '#fff', fontWeight: 700, fontSize: 13, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {loading ? <><span style={{ width: 14, height: 14, border: '2px solid #9ca3af', borderTopColor: 'var(--primary)', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />Analyzing…</> : '🔄 Refresh'}
        </button>
      </div>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '14px 18px', color: '#dc2626', fontSize: 14, marginBottom: 20 }}>⚠️ {error}</div>}

      {loading && !result && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 340, gap: 18 }}>
          <div style={{ position: 'relative', width: 72, height: 72 }}>
            <div style={{ position: 'absolute', inset: 0, border: '5px solid #e5e7eb', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.9s linear infinite' }} />
            <div style={{ position: 'absolute', inset: 10, border: '3px solid #e5e7eb', borderTopColor: 'var(--secondary)', borderRadius: '50%', animation: 'spin 1.3s linear infinite reverse' }} />
          </div>
          <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--dark)' }}>AI analyzing {active.length} listings…</div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Gemini is processing market data</div>
        </div>
      )}

      {result && (
        <>
          {/* Market Health Banner */}
          <div style={{ background: h.bg, border: `2px solid ${h.color}28`, borderRadius: 20, padding: '22px 26px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ fontSize: 56, lineHeight: 1, flexShrink: 0 }}>{h.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 22, color: h.color, marginBottom: 4 }}>{h.label}</div>
              <div style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.6, marginBottom: 8 }}>{result.weeklyForecast}</div>
              <div style={{ fontSize: 13, color: h.color, fontWeight: 700 }}>💡 {result.topOpportunity}</div>
            </div>
            <div style={{ flexShrink: 0, textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>Active Listings</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 32, color: h.color }}>{active.length}</div>
            </div>
          </div>

          {/* Alerts */}
          {result.alerts?.length > 0 && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
              {result.alerts.map((a, i) => (
                <div key={i} style={{ flex: '1 1 280px', background: 'rgba(244,160,37,0.08)', border: '1px solid rgba(244,160,37,0.28)', borderRadius: 10, padding: '10px 16px', fontSize: 13, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ flexShrink: 0 }}>⚠️</span>{a}
                </div>
              ))}
            </div>
          )}

          {/* Hot Crops Grid */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--muted)', textTransform: 'uppercase', marginBottom: 14 }}>🔥 Crop Demand Intelligence</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 14 }}>
              {result.hotCrops?.map((crop, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', border: '1px solid var(--border)', position: 'relative', overflow: 'hidden', transition: 'box-shadow 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.10)'}
                  onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: DEMAND_CLR[crop.demand] || '#f4a025' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, color: 'var(--dark)' }}>{crop.name}</div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: 16 }}>{TREND_ICON[crop.trend] || '➡️'}</span>
                      <span style={{ fontSize: 11, padding: '3px 9px', borderRadius: 99, background: `${DEMAND_CLR[crop.demand]}15`, color: DEMAND_CLR[crop.demand], fontWeight: 700, border: `1px solid ${DEMAND_CLR[crop.demand]}30` }}>{crop.demand}</span>
                    </div>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12, lineHeight: 1.5 }}>{crop.insight}</div>
                  <div style={{ height: 6, borderRadius: 99, background: '#f3f4f6', overflow: 'hidden' }}>
                    <div style={{ width: DEMAND_W[crop.demand] || '50%', height: '100%', background: `linear-gradient(90deg,${DEMAND_CLR[crop.demand]},${DEMAND_CLR[crop.demand]}88)`, borderRadius: 99 }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
                    <span>Low</span><span>High Demand</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live listings table */}
          <div className="card" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>📋</span>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Live Market Feed</div>
              <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--muted)' }}>{active.length} active listings</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f9fafb' }}>
                    {['Crop', 'Farmer', 'Location', 'Qty (kg)', '₹/kg', 'Bids', 'Status'].map(h => (
                      <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, letterSpacing: '0.07em', color: 'var(--muted)', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {active.slice(0, 10).map((l, i) => (
                    <tr key={l.id || i} style={{ borderTop: '1px solid var(--border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f9fafb'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '13px 16px', fontWeight: 700, fontSize: 14 }}>{l.crop || l.crop_name || '—'}</td>
                      <td style={{ padding: '13px 16px', fontSize: 13, color: 'var(--muted)' }}>{l.farmerName || l.farmer_name || '—'}</td>
                      <td style={{ padding: '13px 16px', fontSize: 13, color: 'var(--muted)' }}>{l.location || '—'}</td>
                      <td style={{ padding: '13px 16px', fontSize: 14 }}>{l.quantity || l.quantity_kg || '—'}</td>
                      <td style={{ padding: '13px 16px', fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 15, color: 'var(--primary)' }}>₹{l.currentBid || l.pricePerUnit || l.price_per_kg || '—'}</td>
                      <td style={{ padding: '13px 16px', fontSize: 14 }}>{l.bidCount || l.bid_count || 0}</td>
                      <td style={{ padding: '13px 16px' }}>
                        <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 99, fontWeight: 700, background: l.status === 'bidding' ? 'rgba(220,38,38,0.10)' : 'rgba(22,163,74,0.10)', color: l.status === 'bidding' ? '#dc2626' : '#16a34a', border: `1px solid ${l.status === 'bidding' ? 'rgba(220,38,38,0.20)' : 'rgba(22,163,74,0.20)'}` }}>
                          {l.status === 'bidding' ? '🔴 Live' : '🟢 Open'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {active.length === 0 && <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: 'var(--muted)', fontSize: 14 }}>No active listings right now</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
