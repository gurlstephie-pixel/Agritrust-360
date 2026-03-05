// src/components/ai/AIQualityGrader.jsx
import { useState, useRef } from 'react'
import { gradeProduceImage } from '../../lib/geminiService.js'

const GRADE_STYLE = {
  'A+': { color: '#15803d', bg: 'rgba(21,128,61,0.10)', border: 'rgba(21,128,61,0.30)' },
  'A': { color: '#1a6b3c', bg: 'rgba(26,107,60,0.10)', border: 'rgba(26,107,60,0.28)' },
  'B': { color: '#b45309', bg: 'rgba(180,83,9,0.09)', border: 'rgba(180,83,9,0.28)' },
  'C': { color: '#c2410c', bg: 'rgba(194,65,12,0.09)', border: 'rgba(194,65,12,0.28)' },
  'Rejected': { color: '#dc2626', bg: 'rgba(220,38,38,0.09)', border: 'rgba(220,38,38,0.28)' },
}

export default function AIQualityGrader({ cropName, onResult }) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const fileRef = useRef()

  // Convert numeric score → grade
  const calculateGrade = (score) => {
    if (score >= 90) return 'A+'
    if (score >= 75) return 'A'
    if (score >= 60) return 'B'
    if (score >= 40) return 'C'
    return 'Rejected'
  }

  const handleFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError('')
    setResult(null)

    // Preview image
    const previewReader = new FileReader()
    previewReader.onload = (ev) => setPreview(ev.target.result)
    previewReader.readAsDataURL(file)

    // Send to AI
    const apiReader = new FileReader()
    apiReader.onload = async (ev) => {
      const base64 = ev.target.result.split(',')[1]
      setLoading(true)

      try {
        const aiData = await gradeProduceImage(base64)

        const score = Number(aiData.score) || 0
        const grade = calculateGrade(score)

        const formattedResult = {
          score,
          grade,
          freshness: aiData.freshness,
          shelfLife: aiData.shelf_life,
          defects: aiData.defects && aiData.defects !== "None"
            ? [aiData.defects]
            : [],
          recommendation:
            score < 50
              ? "Not suitable for market sale. Consider disposal."
              : score < 70
              ? "Sell quickly in local markets."
              : "Suitable for retail or wholesale markets."
        }

        setResult(formattedResult)
        onResult?.(formattedResult)
      } catch (err) {
        console.error(err)
        setError('AI grading failed. Check API key or model.')
      } finally {
        setLoading(false)
      }
    }

    apiReader.readAsDataURL(file)
  }

  const gs = result ? GRADE_STYLE[result.grade] : null

  return (
    <div style={{ border: '1.5px solid rgba(41,128,185,0.22)', borderRadius: 16, overflow: 'hidden', background: '#fff' }}>
      
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#1e3a5f,#2d6a9f)', padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>📸</div>
        <div>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 14 }}>AI Quality Grader</div>
          <div style={{ color: 'rgba(255,255,255,0.60)', fontSize: 11 }}>Upload photo → AI grades in seconds</div>
        </div>
        {result && (
          <div style={{ marginLeft: 'auto', background: gs.bg, border: `1.5px solid ${gs.border}`, borderRadius: 10, padding: '4px 14px', color: gs.color, fontWeight: 800, fontSize: 18 }}>
            {result.grade}
          </div>
        )}
      </div>

      <div style={{ padding: 18 }}>

        {/* Upload Box */}
        <div
          onClick={() => fileRef.current?.click()}
          style={{
            border: `2px dashed ${preview ? '#2d6a9f' : '#d1d5db'}`,
            borderRadius: 12,
            cursor: 'pointer',
            overflow: 'hidden',
            marginBottom: 14,
            minHeight: preview ? 0 : 110,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: preview ? 'transparent' : '#fafafa',
          }}
        >
          {preview
            ? <img src={preview} alt="Crop" style={{ width: '100%', height: 180, objectFit: 'cover' }} />
            : <div style={{ textAlign: 'center', padding: 24 }}>
                <div style={{ fontSize: 36 }}>🌿</div>
                <div style={{ fontWeight: 700 }}>Upload Produce Photo</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>JPG · PNG · WebP</div>
              </div>
          }
          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: 16, fontWeight: 600 }}>
            AI is analyzing {cropName || 'produce'}...
          </div>
        )}

        {error && (
          <div style={{ background: '#fef2f2', padding: 10, borderRadius: 8, color: '#dc2626' }}>
            ⚠️ {error}
          </div>
        )}

        {result && !loading && (
          <>
            {/* Score */}
            <div style={{ marginBottom: 12 }}>
              <strong>Score:</strong> {result.score}/100
            </div>

            {/* Freshness & Shelf Life */}
            <div style={{ marginBottom: 12 }}>
              🌿 Freshness: <strong>{result.freshness}</strong><br/>
              ⏱ Shelf Life: <strong>{result.shelfLife}</strong>
            </div>

            {/* Defects */}
            <div style={{ marginBottom: 12 }}>
              ⚠️ Defects:<br/>
              {result.defects.length > 0
                ? result.defects.map((d, i) => <div key={i}>• {d}</div>)
                : <div style={{ color: '#6b7280' }}>None detected</div>
              }
            </div>

            {/* Recommendation */}
            <div style={{ background: '#fef3c7', padding: 10, borderRadius: 8 }}>
              💡 {result.recommendation}
            </div>
          </>
        )}
      </div>
    </div>
  )
}