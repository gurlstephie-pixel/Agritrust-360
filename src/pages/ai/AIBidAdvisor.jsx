// src/components/ai/AIBidAdvisor.jsx
import { useState } from 'react'
import { recommendBid } from '../../lib/geminiService.js'

const STRAT = {
  Aggressive:   { icon: '⚡', color: '#dc2626', desc: 'Win fast — pay premium' },
  Conservative: { icon: '🛡️', color: '#2980b9', desc: 'Play safe — protect margins' },
  Balanced:     { icon: '⚖️', color: '#16a34a', desc: 'Optimal risk/reward ratio' },
}
const WIN = { High: '#16a34a', Medium: '#f4a025', Low: '#dc2626' }

export default function AIBidAdvisor({ cropName, currentBid, minPrice, location, quality, onUseBid }) {
  const [loading, setLoading] = useState(false)
  const [result,  setResult]  = useState(null)
  const [error,   setError]   = useState('')
  const [open,    setOpen]    = useState(false)

  const run = async () => {
    setLoading(true); setError(''); setOpen(true)
    try {
      setResult(await recommendBid(cropName, currentBid || minPrice, minPrice, location, quality || 'Grade A'))
    } catch (e) {
      setError(e.message?.includes('API_KEY') ? 'Add VITE_GEMINI_API_KEY to .env' : 'AI advisor unavailable.')
    } finally { setLoading(false) }
  }

  const s = result ? (STRAT[result.strategy] || STRAT.Balanced) : null

  return (
    <div style={{ borderRadius: 14, overflow: 'hidden', border: '1.5px solid rgba(41,128,185,0.22)', background: '#fff', marginTop: 12 }}>
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg,rgba(41,128,185,0.06),rgba(26,107,60,0.06))', cursor: 'pointer' }}
        onClick={() => !result && !loading && run()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(41,128,185,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🤖</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--dark)' }}>AI Bid Advisor</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>Get smart bid strategy for {cropName}</div>
          </div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); run() }} disabled={loading}
          style={{ padding: '7px 14px', borderRadius: 8, border: 'none', background: loading ? '#e5e7eb' : '#2980b9', color: loading ? '#9ca3af' : '#fff', fontWeight: 700, fontSize: 12, cursor: loading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
          {loading ? <><span style={{ width: 11, height: 11, border: '2px solid #9ca3af', borderTopColor: '#2980b9', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />Analyzing</> : '✨ Analyze'}
        </button>
      </div>

      {open && (
        <div style={{ padding: '14px 16px', borderTop: '1px solid rgba(41,128,185,0.12)' }}>
          {loading && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--muted)', fontSize: 13 }}>
              <div style={{ width: 18, height: 18, border: '3px solid #e5e7eb', borderTopColor: '#2980b9', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
              Analyzing market for {cropName}…
            </div>
          )}
          {error && <div style={{ color: '#dc2626', fontSize: 13 }}>⚠️ {error}</div>}
          {result && !loading && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr 1fr', gap: 8, marginBottom: 12 }}>
                {[
                  { label: 'Min Viable',    val: result.minViableBid,      color: '#2980b9' },
                  { label: '⭐ Recommended', val: result.recommendedBid,    color: 'var(--primary)', big: true },
                  { label: 'Max Safe',      val: result.maxReasonableBid,  color: '#dc2626' },
                ].map(p => (
                  <div key={p.label} style={{ textAlign: 'center', padding: '10px 8px', background: '#f9fafb', borderRadius: 10, border: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 3, fontWeight: 600 }}>{p.label}</div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: p.big ? 20 : 15, color: p.color }}>₹{p.val}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                <div style={{ flex: 1, background: '#f9fafb', borderRadius: 10, padding: '10px 12px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>{s.icon}</span>
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 600 }}>Strategy</div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: s.color }}>{result.strategy}</div>
                    <div style={{ fontSize: 10, color: 'var(--muted)' }}>{s.desc}</div>
                  </div>
                </div>
                <div style={{ flex: 1, background: '#f9fafb', borderRadius: 10, padding: '10px 12px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 18 }}>🎯</span>
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--muted)', fontWeight: 600 }}>Win Probability</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: WIN[result.winProbability] || '#f4a025' }}>{result.winProbability}</div>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 12, color: 'var(--text)', background: 'rgba(244,160,37,0.07)', borderLeft: '3px solid #f4a025', borderRadius: '0 8px 8px 0', padding: '9px 12px', marginBottom: 10 }}>💡 {result.reasoning}</div>
              <div style={{ fontSize: 12, color: '#2980b9', background: 'rgba(41,128,185,0.07)', borderRadius: 8, padding: '8px 12px', marginBottom: 12 }}>📊 {result.marketInsight}</div>

              {onUseBid && (
                <button onClick={() => onUseBid(result.recommendedBid)}
                  style={{ width: '100%', padding: '10px', borderRadius: 10, border: '2px solid #2980b9', background: 'rgba(41,128,185,0.07)', color: '#2980b9', fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#2980b9'; e.currentTarget.style.color = '#fff' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(41,128,185,0.07)'; e.currentTarget.style.color = '#2980b9' }}>
                  ✅ Use Recommended Bid: ₹{result.recommendedBid}/kg
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}