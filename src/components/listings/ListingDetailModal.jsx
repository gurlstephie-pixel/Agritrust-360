// Agritrust 360/src/components/listings/ListingDetailModal.jsx
import Modal from '../ui/Modal.jsx'
import ChemicalsPanel from './ChemicalsPanel.jsx'
import { IconMapPin } from '../ui/Icons.jsx'
import { formatINR, formatDate, listingStatusBadge } from '../../lib/utils.js'

const STATUS_LABEL = {
  active: '🟢 Active', bidding: '🔴 Live Bidding',
  upcoming: '🔵 Upcoming', sold: '✅ Sold',
}

export default function ListingDetailModal({ open, onClose, listing }) {
  if (!listing) return null
  const { crop, location, quantity, unit, quality, currentBid, pricePerUnit,
          bidCount, status, image, farmImage, description, farmerName, harvest } = listing
  const price = currentBid || pricePerUnit

  return (
    <Modal open={open} onClose={onClose} maxWidth={740}>
      {/* Hero image */}
      <div style={{ position:'relative' }}>
        <img src={farmImage || image} alt={crop}
          style={{ width:'100%', height:240, objectFit:'cover' }}
          onError={e => { e.target.src = image }} />
        <button className="btn btn-ghost btn-sm"
          onClick={onClose}
          style={{ position:'absolute', top:12, right:12, background:'rgba(255,255,255,0.90)', borderRadius:'50%', padding:8 }}>
          ✕
        </button>
        <span className={`badge ${listingStatusBadge(status)}`}
          style={{ position:'absolute', bottom:16, left:16, fontSize:13 }}>
          {STATUS_LABEL[status] || status}
        </span>
      </div>

      <div style={{ padding:28 }}>
        {/* Title row */}
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:20 }}>
          <div>
            <h2 style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:26 }}>{crop}</h2>
            <div style={{ color:'var(--muted)', display:'flex', alignItems:'center', gap:4, marginTop:4 }}>
              <IconMapPin size={14} />{location}
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:32 }}>
              {formatINR(price)}
            </div>
            <div style={{ fontSize:13, color:'var(--muted)' }}>per {unit} · {bidCount} bid{bidCount !== 1 ? 's' : ''}</div>
          </div>
        </div>

        {/* Description */}
        {description && (
          <div style={{ background:'var(--light)', borderRadius:12, padding:16, marginBottom:20 }}>
            <p style={{ fontSize:14, lineHeight:1.75, color:'var(--text)' }}>{description}</p>
          </div>
        )}

        {/* Key details grid */}
        <div className="grid-2" style={{ gap:10, marginBottom:20 }}>
          {[
            { label:'Quantity',      value:`${quantity} ${unit}`, icon:'📦' },
            { label:'Quality Grade', value:quality,               icon:'⭐' },
            { label:'Farmer',        value:farmerName,            icon:'👨‍🌾' },
            { label:'Harvest Date',  value:formatDate(harvest),   icon:'📅' },
          ].map(r => (
            <div key={r.label} style={{ display:'flex', gap:10, padding:'10px 14px', background:'#fff', borderRadius:10, border:'1px solid var(--border)' }}>
              <span style={{ fontSize:18 }}>{r.icon}</span>
              <div>
                <div style={{ fontSize:11, color:'var(--muted)' }}>{r.label}</div>
                <div style={{ fontWeight:600, fontSize:14 }}>{r.value || '—'}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Chemicals */}
        <div style={{ marginBottom:20 }}>
          <ChemicalsPanel listing={listing} />
        </div>

        {/* Photo strip */}
        <div style={{ display:'flex', gap:10 }}>
          <img src={image} alt="crop"
            style={{ width:90, height:90, borderRadius:12, objectFit:'cover' }}
            onError={e => e.target.style.display = 'none'} />
          {farmImage && (
            <img src={farmImage} alt="farm"
              style={{ width:90, height:90, borderRadius:12, objectFit:'cover' }}
              onError={e => e.target.style.display = 'none'} />
          )}
          <div style={{ flex:1, background:'var(--light)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--muted)', fontSize:13 }}>
            + More in gallery
          </div>
        </div>
      </div>
    </Modal>
  )
}