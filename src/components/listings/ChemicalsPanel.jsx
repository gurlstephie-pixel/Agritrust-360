const PANEL = [
  { key: 'chemicals', label: 'Chemicals', emoji: 'Chem', color: 'rgba(39,174,96,0.08)', border: 'rgba(39,174,96,0.25)' },
  { key: 'pesticides', label: 'Pesticides', emoji: 'Pest', color: 'rgba(244,160,37,0.08)', border: 'rgba(244,160,37,0.25)' },
  { key: 'fertilizers', label: 'Fertilizers', emoji: 'Fert', color: 'rgba(142,68,173,0.08)', border: 'rgba(142,68,173,0.25)' },
]

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (!value) return []
  if (typeof value === 'string') {
    return value
      .replace(/[{}]/g, '')
      .split(',')
      .map(v => v.trim().replace(/^"|"$/g, ''))
      .filter(Boolean)
  }
  return []
}

export default function ChemicalsPanel({ listing }) {
  return (
    <div>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>
        Agricultural Inputs - Full Transparency
      </div>

      <div className="grid-3" style={{ gap: 12 }}>
        {PANEL.map((p) => {
          const items = toArray(listing?.[p.key])
          return (
            <div key={p.key} style={{ padding: 14, background: p.color, borderRadius: 12, border: `1px solid ${p.border}` }}>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {p.emoji} {p.label}
              </div>
              {(items.length ? items : ['None']).map((item) => (
                <span key={item} className="tag" style={{ marginRight: 4, marginBottom: 4, display: 'inline-block' }}>
                  {item}
                </span>
              ))}
            </div>
          )
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
        {listing?.water && (
          <div style={{ background: 'var(--info-light)', borderRadius: 10, padding: '10px 14px', flex: 1, minWidth: 140 }}>
            <div style={{ fontSize: 11, color: 'var(--info)', fontWeight: 700, textTransform: 'uppercase' }}>Irrigation</div>
            <div style={{ fontSize: 13, marginTop: 4, fontWeight: 500 }}>{listing.water}</div>
          </div>
        )}
        {listing?.soilType && (
          <div style={{ background: 'rgba(244,160,37,0.08)', borderRadius: 10, padding: '10px 14px', flex: 1, minWidth: 140 }}>
            <div style={{ fontSize: 11, color: 'var(--secondary-dark)', fontWeight: 700, textTransform: 'uppercase' }}>Soil Type</div>
            <div style={{ fontSize: 13, marginTop: 4, fontWeight: 500 }}>{listing.soilType}</div>
          </div>
        )}
      </div>

      {Array.isArray(listing?.certifications) && listing.certifications.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', marginBottom: 8 }}>CERTIFICATIONS</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {listing.certifications.map((c) => (
              <span key={c} className="badge badge-green">{c}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
