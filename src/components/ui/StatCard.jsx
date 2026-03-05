// Agritrust 360/src/components/ui/StatCard.jsx

export default function StatCard({ icon, label, value, sub, color = 'var(--primary)', style = {} }) {
  return (
    <div className="stat-card anim-slideUp" style={style}>
      <div className="stat-icon" style={{ background: color + '18', color }}>
        {icon}
      </div>
      <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 30, fontWeight: 800, color: 'var(--dark)', lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', marginTop: 6 }}>{label}</div>
      {sub && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}