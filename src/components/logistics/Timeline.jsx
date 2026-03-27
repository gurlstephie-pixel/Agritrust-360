// Agritrust 360/src/components/logistics/Timeline.jsx

export default function Timeline({ steps = [] }) {
  return (
    <div>
      {steps.map((step, i) => (
        <div key={i}>
          <div className="timeline-step">
            <div className={`timeline-dot ${step.done ? 'done' : i === steps.findIndex(s => !s.done) ? 'active' : 'pending'}`}>
              {step.done ? '✓' : i + 1}
            </div>
            <div>
              <div style={{ fontWeight:600, fontSize:14 }}>{step.event}</div>
              <div style={{ fontSize:12, color:'var(--muted)' }}>{step.date}</div>
              {step.note && <div style={{ fontSize:12, color:'var(--info)', marginTop:2 }}>{step.note}</div>}
            </div>
          </div>
          {i < steps.length - 1 && (
            <div className={`timeline-line ${step.done ? 'done' : 'pending'}`} />
          )}
        </div>
      ))}
    </div>
  )
}