import { useState, useRef } from 'react'
import { gradeProduceImage } from '../../lib/geminiService.js'

const GRADE_STYLE = {
  'A+': { color: '#15803d', bg: 'rgba(21,128,61,0.10)', border: 'rgba(21,128,61,0.30)' },
  'A': { color: '#1a6b3c', bg: 'rgba(26,107,60,0.10)', border: 'rgba(26,107,60,0.28)' },
  'B': { color: '#b45309', bg: 'rgba(180,83,9,0.09)', border: 'rgba(180,83,9,0.28)' },
  'C': { color: '#c2410c', bg: 'rgba(194,65,12,0.09)', border: 'rgba(194,65,12,0.28)' },
  Rejected: { color: '#dc2626', bg: 'rgba(220,38,38,0.09)', border: 'rgba(220,38,38,0.28)' },
}

function calculateGrade(score) {
  if (score >= 90) return 'A+'
  if (score >= 75) return 'A'
  if (score >= 60) return 'B'
  if (score >= 40) return 'C'
  return 'Rejected'
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (ev) => resolve(ev.target.result)
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })
}

export default function AIQualityGrader({ cropName, onResult }) {
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [error, setError] = useState('')
  const [summary, setSummary] = useState(null)
  const fileRef = useRef()

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    setError('')
    setResults([])
    setSummary(null)
    setLoading(true)

    try {
      const parsed = []

      for (const file of files) {
        const imageDataUrl = await readAsDataUrl(file)
        const aiData = await gradeProduceImage(imageDataUrl)

        const score = Number(aiData.score) || 0
        const grade = calculateGrade(score)

        parsed.push({
          fileName: file.name,
          preview: imageDataUrl,
          score,
          grade,
          freshness: aiData.freshness,
          shelfLife: aiData.shelf_life,
          defects: aiData.defects && aiData.defects !== 'None'
            ? [aiData.defects]
            : [],
          recommendation:
            score < 50
              ? 'Not suitable for market sale. Consider disposal.'
              : score < 70
                ? 'Sell quickly in local markets.'
                : 'Suitable for retail or wholesale markets.',
        })
      }

      const avgScore = Math.round(
        parsed.reduce((sum, item) => sum + item.score, 0) / parsed.length
      )
      const summaryData = {
        count: parsed.length,
        avgScore,
        overallGrade: calculateGrade(avgScore),
      }

      setResults(parsed)
      setSummary(summaryData)
      onResult?.({ images: parsed, summary: summaryData })
    } catch (err) {
      console.error(err)
      setError(err?.message || 'AI grading failed. Check API key/model or image size.')
    } finally {
      setLoading(false)
    }
  }

  const summaryStyle = summary ? GRADE_STYLE[summary.overallGrade] : null

  return (
    <div style={{ border: '1.5px solid rgba(41,128,185,0.22)', borderRadius: 16, overflow: 'hidden', background: '#fff' }}>
      <div style={{ background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>AI</div>
        <div>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>AI Quality Grader</div>
          <div style={{ color: 'rgba(255,255,255,0.60)', fontSize: 11 }}>Upload one or more photos for quality scoring</div>
        </div>
        {summary && (
          <div style={{ marginLeft: 'auto', background: summaryStyle.bg, border: `1.5px solid ${summaryStyle.border}`, borderRadius: 10, padding: '6px 12px', color: summaryStyle.color, fontWeight: 800, fontSize: 14 }}>
            Overall {summary.overallGrade} ({summary.avgScore}/100)
          </div>
        )}
      </div>

      <div style={{ padding: 18 }}>
        <div
          onClick={() => fileRef.current?.click()}
          style={{
            border: '2px dashed #d1d5db',
            borderRadius: 12,
            cursor: 'pointer',
            marginBottom: 14,
            minHeight: 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#fafafa',
          }}
        >
          <div style={{ textAlign: 'center', padding: 20 }}>
            <div style={{ fontWeight: 700 }}>Upload Produce Photos</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>JPG / PNG / WebP - multiple files supported</div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFiles} style={{ display: 'none' }} />
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: 16, fontWeight: 600 }}>
            Analyzing {cropName || 'produce'} photos...
          </div>
        )}

        {error && (
          <div style={{ background: '#fef2f2', padding: 10, borderRadius: 8, color: '#dc2626', marginBottom: 12 }}>
            {error}
          </div>
        )}

        {!loading && summary && (
          <div style={{ marginBottom: 16, padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid #e5e7eb' }}>
            <strong>{summary.count}</strong> photo(s) analyzed. Average score: <strong>{summary.avgScore}</strong>, overall grade: <strong>{summary.overallGrade}</strong>.
          </div>
        )}

        {!loading && results.length > 0 && (
          <div style={{ display: 'grid', gap: 12 }}>
            {results.map((item) => {
              const gs = GRADE_STYLE[item.grade]
              return (
                <div key={item.fileName} style={{ border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', gap: 14, padding: 12 }}>
                    <img src={item.preview} alt={item.fileName} style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 8 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{item.fileName}</div>
                        <div style={{ padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: gs.color, background: gs.bg, border: `1px solid ${gs.border}` }}>
                          {item.grade} ({item.score}/100)
                        </div>
                      </div>
                      <div style={{ fontSize: 13, marginBottom: 4 }}>
                        Freshness: <strong>{item.freshness || '-'}</strong> | Shelf life: <strong>{item.shelfLife || '-'}</strong>
                      </div>
                      <div style={{ fontSize: 13, marginBottom: 4 }}>
                        Defects: {item.defects.length ? item.defects.join(', ') : 'None detected'}
                      </div>
                      <div style={{ fontSize: 13, color: '#6b7280' }}>{item.recommendation}</div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
