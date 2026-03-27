// src/components/ai/AIPricePredictor.jsx
// Usage in AddListing Step 1:
// <AIPricePredictor cropName={form.cropName} quantity={form.quantity} location={form.location} onUsePrice={(p) => setForm(f=>({...f,pricePerUnit:p}))} />
import { useState } from 'react'
import { predictCropPrice } from '../../lib/geminiService.js'

const TREND = { Rising: { icon: '📈', color: '#16a34a' }, Stable: { icon: '➡️', color: '#f4a025' }, Falling: { icon: '📉', color: '#dc2626' } }
const CONF  = { High: '#16a34a', Medium: '#f4a025', Low: '#dc2626' }

export default function AIPricePredictor({ cropName, quantity, location, onUsePrice }) {
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState(null)
  const [error,   setError]   = useState('')

  const run = async () => {
    if (!cropName?.trim()) { setError('Enter a crop name above first.'); return }
    setLoading(true); setError(''); setResult(null)
    try {
      const month = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })
      setResult(await predictCropPrice(cropName, quantity || 100, location || 'India', month))
    } catch (e) {
      setError(e.message?.includes('API_KEY') ? 'Add VITE_OPENROUTER_API_KEY to your .env file.' : 'AI unavailable. Try again.')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ marginTop: 20, borderRadius: 16, overflow: 'hidden', border: '1.5px solid rgba(26,107,60,0.22)', background: 'linear-gradient(135deg,rgba(26,107,60,0.04),rgba(244,160,37,0.04))' }}>
      <div style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(26,107,60,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🤖</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--dark)' }}>AI Price Predictor</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Gemini analyzes current market rates</div>
          </div>
        </div>
        <button onClick={run} disabled={loading}
          style={{ padding: '8px 18px', borderRadius: 10, border: 'none', background: loading ? '#e5e7eb' : 'var(--primary)', color: loading ? '#9ca3af' : '#fff', fontWeight: 700, fontSize: 13, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 7 }}>
          {loading ? <><span style={{ width: 13, height: 13, border: '2px solid #9ca3af', borderTopColor: 'var(--primary)', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />Analyzing…</> : <>✨ Predict Price</>}
        </button>
      </div>

      {error && <div style={{ margin: '0 18px 14px', padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, fontSize: 13, color: '#dc2626' }}>⚠️ {error}</div>}

      {result && (
        <div style={{ padding: '0 18px 18px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 10, marginBottom: 14 }}>
            {[
              { label: 'Market Low',    val: result.minPrice,          color: '#2980b9', bg: 'rgba(41,128,185,0.07)' },
              { label: '✅ Recommended', val: result.recommendedPrice,  color: 'var(--primary)', bg: 'rgba(26,107,60,0.09)', big: true },
              { label: 'Market High',   val: result.maxPrice,          color: '#16a34a', bg: 'rgba(22,163,74,0.07)' },
            ].map(p => (
              <div key={p.label} style={{ background: p.bg, borderRadius: 12, padding: '12px 10px', textAlign: 'center', border: `1px solid ${p.color}25` }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 4, fontWeight: 600 }}>{p.label}</div>
                <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: p.big ? 22 : 17, color: p.color }}>₹{p.val}</div>
                <div style={{ fontSize: 10, color: 'var(--muted)' }}>/kg</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            {[
              { label: 'Market Trend',  value: result.marketTrend, icon: TREND[result.marketTrend]?.icon || '➡️', color: TREND[result.marketTrend]?.color || '#f4a025' },
              { label: 'AI Confidence', value: result.confidence,  icon: '🎯', color: CONF[result.confidence] || '#f4a025' },
            ].map(i => (
              <div key={i.label} style={{ flex: 1, background: '#fff', borderRadius: 10, padding: '10px 14px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 20 }}>{i.icon}</span>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 600 }}>{i.label}</div>
                  <div style={{ fontWeight: 700, color: i.color, fontSize: 14 }}>{i.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: 'rgba(244,160,37,0.08)', borderLeft: '3px solid var(--secondary)', borderRadius: '0 10px 10px 0', padding: '10px 14px', fontSize: 13, marginBottom: 12 }}>
            💡 {result.reasoning}
          </div>

          {result.tips?.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              {result.tips.map((t, i) => (
                <div key={i} style={{ fontSize: 12, color: 'var(--text)', display: 'flex', gap: 8, marginBottom: 5 }}>
                  <span style={{ color: 'var(--primary)', flexShrink: 0 }}>✓</span>{t}
                </div>
              ))}
            </div>
          )}

          {onUsePrice && (
            <button onClick={() => onUsePrice(result.recommendedPrice)}
              style={{ width: '100%', padding: '11px', borderRadius: 10, border: '2px solid var(--primary)', background: 'rgba(26,107,60,0.07)', color: 'var(--primary)', fontWeight: 700, fontSize: 14, cursor: 'pointer', transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--primary)'; e.currentTarget.style.color = '#fff' }}
              onMouseLeave={e => { e.currentTarget.style.background = 'rgba(26,107,60,0.07)'; e.currentTarget.style.color = 'var(--primary)' }}>
              ✅ Use ₹{result.recommendedPrice}/kg as my listing price
            </button>
          )}
        </div>
      )}
    </div>
  )
}
