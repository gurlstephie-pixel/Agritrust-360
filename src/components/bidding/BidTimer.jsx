// Agritrust 360/src/components/bidding/BidTimer.jsx
import { useState, useEffect } from 'react'
import { IconClock } from '../ui/Icons.jsx'

function pad(n) { return String(n).padStart(2, '0') }

export default function BidTimer({ endsAt }) {
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    const calc = () => Math.max(0, Math.floor((new Date(endsAt) - Date.now()) / 1000))
    setRemaining(calc())
    const id = setInterval(() => setRemaining(calc()), 1000)
    return () => clearInterval(id)
  }, [endsAt])

  const h = Math.floor(remaining / 3600)
  const m = Math.floor((remaining % 3600) / 60)
  const s = remaining % 60
  const isUrgent = remaining < 300  // last 5 min

  return (
    <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 14px', borderRadius:20, background: isUrgent ? 'var(--error-light)' : 'var(--primary-light)', border:`1px solid ${isUrgent ? 'rgba(192,57,43,0.25)' : 'rgba(26,107,60,0.25)'}` }}>
      <IconClock size={14} color={isUrgent ? 'var(--error)' : 'var(--primary)'} />
      <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:15, color: isUrgent ? 'var(--error)' : 'var(--primary)', fontVariantNumeric:'tabular-nums' }}>
        {h > 0 && `${pad(h)}:`}{pad(m)}:{pad(s)}
      </span>
    </div>
  )
}