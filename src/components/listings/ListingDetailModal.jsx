import Modal from '../ui/Modal.jsx'
import ChemicalsPanel from './ChemicalsPanel.jsx'
import { IconMapPin } from '../ui/Icons.jsx'
import { formatINR, formatDate, listingStatusBadge } from '../../lib/utils.js'

const STATUS_LABEL = {
  active: 'Active',
  pending: 'Pending',
  sold: 'Sold',
  closed: 'Closed',
  cancelled: 'Cancelled',
  expired: 'Expired',
}

function toArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (!value) return []
  return String(value).split(',').map(v => v.trim()).filter(Boolean)
}

export default function ListingDetailModal({ open, onClose, listing }) {
  if (!listing || !open) return null

  const {
    crop,
    location,
    quantity_kg,
    price_per_kg,
    quality,
    current_bid,
    bid_count,
    status,
    image_url,
    image_urls,
    description,
    farmer_name,
    created_at,
  } = listing

  const displayPrice = current_bid || price_per_kg || 0
  const displayQuantity = quantity_kg || 0
  const farmerDisplayName = farmer_name || listing?.farmerName || '—'
  const galleryImages = [image_url, ...(Array.isArray(image_urls) ? image_urls : [])]
    .filter(Boolean)
    .filter((url, index, arr) => arr.indexOf(url) === index)

  const normalizedListing = {
    ...listing,
    chemicals: toArray(listing?.chemicals),
    pesticides: toArray(listing?.pesticides),
    fertilizers: toArray(listing?.fertilizers),
    soilType: listing?.soilType || listing?.soil_type,
    water: listing?.water || listing?.water_source,
  }

  return (
    <Modal open={open} onClose={onClose} maxWidth={740}>
      <div style={{ position: 'relative' }}>
        {galleryImages[0] ? (
          <img
            src={galleryImages[0]}
            alt={crop || 'Crop'}
            style={{ width: '100%', height: 240, objectFit: 'cover' }}
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/740x240?text=No+Image'
              e.target.alt = 'No image available'
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: 240,
              background: '#f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
              fontSize: 18,
            }}
          >
            No image available
          </div>
        )}

        <button
          className="btn btn-ghost btn-sm"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: 'rgba(255,255,255,0.90)',
            borderRadius: '50%',
            padding: 8,
            border: 'none',
            cursor: 'pointer',
          }}
        >
          x
        </button>

        <span
          className={`badge ${listingStatusBadge(status)}`}
          style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
            fontSize: 13,
            padding: '6px 12px',
          }}
        >
          {STATUS_LABEL[status?.toLowerCase()] || status || 'Unknown'}
        </span>
      </div>

      <div style={{ padding: 28 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 24,
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: "'Syne',sans-serif",
                fontWeight: 800,
                fontSize: 28,
                margin: 0,
              }}
            >
              {crop || 'Unnamed Produce'}
            </h2>
            <div
              style={{
                color: 'var(--muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginTop: 6,
                fontSize: 15,
              }}
            >
              <IconMapPin size={16} />
              {location || 'Location not specified'}
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontFamily: "'Syne',sans-serif",
                fontWeight: 800,
                color: 'var(--primary)',
                fontSize: 32,
              }}
            >
              {formatINR(displayPrice)}
            </div>
            <div style={{ fontSize: 14, color: 'var(--muted)' }}>
              per kg | {bid_count || 0} bid{bid_count !== 1 ? 's' : ''}
            </div>
          </div>
        </div>

        {description && (
          <div
            style={{
              background: 'var(--light)',
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
              fontSize: 15,
              lineHeight: 1.7,
            }}
          >
            {description}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 16,
            marginBottom: 28,
          }}
        >
          {[
            { label: 'Quantity', value: `${displayQuantity.toLocaleString()} kg` },
            { label: 'Quality Grade', value: quality || '—' },
            { label: 'Farmer', value: farmerDisplayName },
            { label: 'Listed On', value: formatDate(created_at) },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                display: 'flex',
                gap: 12,
                padding: '14px 16px',
                background: '#fff',
                borderRadius: 12,
                border: '1px solid var(--border)',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>{item.label}</div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{item.value}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginBottom: 28 }}>
          <ChemicalsPanel listing={normalizedListing} />
        </div>

        {galleryImages.length > 0 ? (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {galleryImages.slice(0, 8).map((url, idx) => (
              <img
                key={`${url}-${idx}`}
                src={url}
                alt={`crop-${idx + 1}`}
                style={{ width: 100, height: 100, borderRadius: 12, objectFit: 'cover' }}
                onError={(e) => {
                  e.target.style.display = 'none'
                }}
              />
            ))}
          </div>
        ) : (
          <div
            style={{
              height: 100,
              background: 'var(--light)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--muted)',
              fontSize: 14,
            }}
          >
            No photos available
          </div>
        )}
      </div>
    </Modal>
  )
}
