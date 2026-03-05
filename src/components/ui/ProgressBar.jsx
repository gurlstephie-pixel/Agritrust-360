// Agritrust 360/src/components/ui/ProgressBar.jsx

export default function ProgressBar({ value = 0, max = 100, height = 8, style = {} }) {
  const pct = Math.round(Math.min(Math.max((value / max) * 100, 0), 100))
  return (
    <div className="progress-bar" style={{ height, ...style }}>
      <div className="progress-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}