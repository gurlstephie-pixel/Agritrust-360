// Agritrust 360/src/pages/mediator/MediatorVerify.jsx
// UPDATED — now includes AI Quality Grader panel
import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import AIQualityGrader from '../../pages/ai/AIQualityGrader.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'

export default function MediatorVerify() {
  const { isDemoUser, listings } = useAuth()
  const [selected,  setSelected]  = useState(null)
  const [aiGrades,  setAiGrades]  = useState({})   // listingId → AI suggested grade
  const [manGrades, setManGrades] = useState({})   // listingId → manually confirmed grade
  const [mode,      setMode]      = useState('ai') // 'ai' | 'manual'

  const toVerify = isDemoUser
    ? listings.filter(l => l.status === 'bidding' || l.status === 'active')
    : []

  const handleAIGrade = (grade) => {
    if (!selected) return
    setAiGrades(p => ({ ...p, [selected.id]: grade }))
  }

  const confirmGrade = (grade) => {
    if (!selected) return
    setManGrades(p => ({ ...p, [selected.id]: grade }))
  }

  const GRADES = ['A+', 'A', 'B', 'C', 'Rejected']
  const GRADE_COLOR = { 'A+':'#16a34a','A':'#22c55e','B':'#f59e0b','C':'#f97316','Rejected':'#dc2626' }

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:24 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:'var(--dark)' }}>
          Quality Verification
        </h2>
        <p style={{ color:'var(--muted)', fontSize:14, marginTop:4 }}>
          Verify produce quality · AI Vision grading available
        </p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1.4fr', gap:20 }}>
        {/* ── Left: listing list ── */}
        <div>
          <div style={{ fontSize:11, fontWeight:700, letterSpacing:'0.08em', color:'var(--muted)', textTransform:'uppercase', marginBottom:12 }}>
            Pending Verification ({toVerify.length})
          </div>

          {toVerify.length === 0 ? (
            <div className="card card-p">
              <EmptyState icon="✅" title="Nothing to verify"
                description="No active or bidding listings currently require quality verification." />
            </div>
          ) : toVerify.map(l => {
            const aiG  = aiGrades[l.id]
            const manG = manGrades[l.id]
            const finalGrade = manG || aiG
            return (
              <div key={l.id} onClick={() => setSelected(l)}
                style={{
                  background: selected?.id===l.id ? 'var(--primary-light)' : '#fff',
                  border:`2px solid ${selected?.id===l.id?'var(--primary)':'var(--border)'}`,
                  borderRadius:14, padding:'14px 16px', marginBottom:10, cursor:'pointer', transition:'all 0.15s',
                }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <img src={l.image||'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'}
                    alt={l.crop} style={{ width:42, height:42, borderRadius:8, objectFit:'cover', flexShrink:0 }}
                    onError={e => e.target.src='https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:14, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{l.crop}</div>
                    <div style={{ fontSize:12, color:'var(--muted)' }}>{l.farmerName} · {l.quantity} kg</div>
                  </div>
                  {finalGrade && (
                    <span style={{ padding:'2px 10px', borderRadius:99, fontSize:12, fontWeight:700, background:`${GRADE_COLOR[finalGrade]}15`, color:GRADE_COLOR[finalGrade], flexShrink:0 }}>
                      {manG ? '✓' : '🤖'} {finalGrade}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* ── Right: detail + AI panel ── */}
        <div>
          {!selected ? (
            <div className="card card-p" style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300 }}>
              <EmptyState icon="🔍" title="Select a listing"
                description="Click any listing on the left to start verification." />
            </div>
          ) : (
            <>
              {/* Listing info */}
              <div className="card card-p" style={{ marginBottom:16 }}>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12 }}>
                  <img src={selected.image||'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=120'}
                    alt={selected.crop} style={{ width:60, height:60, borderRadius:10, objectFit:'cover' }}
                    onError={e => e.target.src='https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=120'} />
                  <div>
                    <h3 style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:800, marginBottom:2 }}>{selected.crop}</h3>
                    <div style={{ fontSize:13, color:'var(--muted)' }}>{selected.farmerName} · {selected.location}</div>
                    <div style={{ fontSize:13, color:'var(--muted)' }}>{selected.quantity} kg · Grade {selected.qualityGrade}</div>
                  </div>
                </div>

                {/* Mode toggle */}
                <div style={{ display:'flex', gap:8, marginBottom:14 }}>
                  {[['ai','🤖 AI Grader'],['manual','✏️ Manual']].map(([m, label]) => (
                    <button key={m} onClick={() => setMode(m)} style={{
                      flex:1, padding:'8px', borderRadius:8, cursor:'pointer', fontWeight:600, fontSize:13,
                      border:`2px solid ${mode===m?'var(--primary)':'var(--border)'}`,
                      background: mode===m ? 'var(--primary-light)' : '#fff',
                      color: mode===m ? 'var(--primary)' : 'var(--text)',
                    }}>{label}</button>
                  ))}
                </div>

                {/* AI grader */}
                {mode === 'ai' && (
                  <AIQualityGrader
                    cropName={selected.crop}
                    onGradeAssigned={handleAIGrade}
                  />
                )}

                {/* Manual grader */}
                {mode === 'manual' && (
                  <>
                    <div style={{ fontSize:12, fontWeight:700, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:10 }}>
                      Assign Grade Manually
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
                      {GRADES.map(g => (
                        <button key={g} onClick={() => confirmGrade(g)} style={{
                          padding:'10px 6px', borderRadius:10, cursor:'pointer', fontWeight:700, fontSize:13,
                          border:`2px solid ${manGrades[selected.id]===g?GRADE_COLOR[g]:'var(--border)'}`,
                          background: manGrades[selected.id]===g ? `${GRADE_COLOR[g]}12` : '#fff',
                          color: manGrades[selected.id]===g ? GRADE_COLOR[g] : 'var(--text)',
                        }}>{g}</button>
                      ))}
                    </div>
                  </>
                )}

                {/* Final grade display */}
                {(aiGrades[selected.id] || manGrades[selected.id]) && (
                  <div style={{ marginTop:14, padding:'12px 16px', borderRadius:10, background:'rgba(22,163,74,0.08)', border:'1px solid rgba(22,163,74,0.25)' }}>
                    <span style={{ fontWeight:700, fontSize:13, color:'var(--primary)' }}>
                      {manGrades[selected.id]
                        ? `✅ Confirmed Grade: ${manGrades[selected.id]}`
                        : `🤖 AI Suggested: ${aiGrades[selected.id]} — confirm above`}
                    </span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}