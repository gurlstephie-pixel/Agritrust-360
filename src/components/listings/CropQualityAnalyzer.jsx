// Agritrust 360/src/components/listings/CropQualityAnalyzer.jsx
import { useState } from 'react'
import { analyzeCropQuality } from '../../hooks/useCropAnalysis.js'

const METRIC_ICONS = {
  appearance: '👁️',
  color:      '🎨',
  size:       '📏',
  freshness:  '✨',
  defects:    '🔍',
}

function ScoreBar({ label, score, icon }) {
  const color = score >= 80 ? 'var(--primary)' : score >= 60 ? 'var(--secondary)' : 'var(--accent)'
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5, fontSize:13 }}>
        <span style={{ fontWeight:600 }}>{icon} {label.charAt(0).toUpperCase() + label.slice(1)}</span>
        <span style={{ fontWeight:700, color }}>{score}%</span>
      </div>
      <div style={{ background:'var(--border)', borderRadius:99, height:8, overflow:'hidden' }}>
        <div style={{
          width:`${score}%`, height:'100%', borderRadius:99, background:color,
          transition:'width 1s cubic-bezier(0.4,0,0.2,1)',
        }} />
      </div>
    </div>
  )
}

/**
 * Props:
 *  imageFile  — File object (preferred, avoids CORS)
 *  imageUrl   — fallback public URL string
 *  cropName   — name of the crop for better AI context
 *  onGradeDetected — callback(grade: string) to auto-fill parent form
 */
export default function CropQualityAnalyzer({ imageFile, imageUrl, cropName, onGradeDetected }) {
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult]       = useState(null)
  const [error, setError]         = useState(null)

  // Use File object if available, otherwise fall back to URL
  const source = imageFile || imageUrl
  if (!source) return null

  const run = async () => {
    setAnalyzing(true); setResult(null); setError(null)
    const { result: data, error: err } = await analyzeCropQuality(source, cropName || 'crop')
    setAnalyzing(false)
    if (err) { setError(err); return }
    setResult(data)
    if (onGradeDetected) onGradeDetected(data.grade)
  }

  const scoreColor = s => s >= 80 ? 'var(--primary)' : s >= 60 ? 'var(--secondary)' : 'var(--accent)'

  return (
    <div style={{
      marginTop:16, padding:20, borderRadius:14,
      border:'1.5px solid var(--border)', background:'var(--light)',
    }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
        <div style={{ fontWeight:700, fontSize:15 }}>🤖 AI Quality Analysis</div>
        <button onClick={run} disabled={analyzing} style={{
          padding:'8px 18px', borderRadius:10, border:'none',
          cursor: analyzing ? 'not-allowed' : 'pointer',
          background: analyzing ? 'var(--border)' : 'var(--primary)',
          color: analyzing ? 'var(--muted)' : '#fff',
          fontWeight:700, fontSize:13, transition:'all 0.2s',
        }}>
          {analyzing ? '🔍 Analyzing...' : result ? '🔄 Re-analyze' : '🔍 Analyze Quality'}
        </button>
      </div>

      {analyzing && (
        <div style={{ textAlign:'center', padding:'24px 0', color:'var(--muted)', fontSize:14 }}>
          <div style={{ fontSize:32, marginBottom:10 }}>🌾</div>
          Inspecting your crop image with AI...
        </div>
      )}

      {error && (
        <div style={{ padding:12, borderRadius:10, background:'#fff0f0', color:'var(--accent)', fontSize:13 }}>
          ⚠️ {error}
        </div>
      )}

      {result && !analyzing && (
        <div className="anim-fadeIn">
          {/* Overall Score Ring */}
          <div style={{
            display:'flex', alignItems:'center', gap:20, padding:16,
            borderRadius:12, background:'#fff', marginBottom:18,
            border:'1px solid var(--border)',
          }}>
            <div style={{ flexShrink:0 }}>
              <div style={{
                width:72, height:72, borderRadius:'50%',
                background:`conic-gradient(${scoreColor(result.overallScore)} ${result.overallScore * 3.6}deg, var(--border) 0deg)`,
                display:'flex', alignItems:'center', justifyContent:'center',
              }}>
                <div style={{
                  width:56, height:56, borderRadius:'50%', background:'#fff',
                  display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                }}>
                  <span style={{ fontWeight:900, fontSize:18, color:scoreColor(result.overallScore), lineHeight:1 }}>
                    {result.overallScore}
                  </span>
                  <span style={{ fontSize:10, color:'var(--muted)' }}>/ 100</span>
                </div>
              </div>
            </div>
            <div>
              <div style={{ fontWeight:800, fontSize:18 }}>{result.grade}</div>
              <div style={{ fontSize:13, color:'var(--muted)', marginTop:4, lineHeight:1.5 }}>{result.summary}</div>
              <div style={{
                display:'inline-block', marginTop:8, padding:'3px 12px', borderRadius:99,
                fontSize:12, fontWeight:700,
                background: scoreColor(result.overallScore) + '20',
                color: scoreColor(result.overallScore),
              }}>
                {result.overallScore >= 80 ? '✅ Market Ready' : result.overallScore >= 60 ? '⚠️ Acceptable' : '❌ Below Standard'}
              </div>
            </div>
          </div>

          {/* Score Bars */}
          <div style={{ marginBottom:16 }}>
            {Object.entries(result.breakdown).map(([key, val]) => (
              <ScoreBar key={key} label={key} score={val} icon={METRIC_ICONS[key] || '📊'} />
            ))}
          </div>

          {/* Issues */}
          {result.issues?.filter(Boolean).length > 0 && (
            <div style={{ marginBottom:12 }}>
              <div style={{ fontWeight:700, fontSize:13, marginBottom:6 }}>⚠️ Issues Detected</div>
              {result.issues.filter(Boolean).map((issue, i) => (
                <div key={i} style={{ fontSize:13, color:'var(--accent)', padding:'4px 0' }}>• {issue}</div>
              ))}
            </div>
          )}

          {/* Recommendations */}
          {result.recommendations?.filter(Boolean).length > 0 && (
            <div>
              <div style={{ fontWeight:700, fontSize:13, marginBottom:6 }}>💡 Recommendations</div>
              {result.recommendations.filter(Boolean).map((rec, i) => (
                <div key={i} style={{ fontSize:13, color:'var(--muted)', padding:'4px 0' }}>• {rec}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}