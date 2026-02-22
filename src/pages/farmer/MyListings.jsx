// agriconnect/src/pages/farmer/MyListings.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { useListings } from '../../hooks/useListings.js'
import { useNotification } from '../../hooks/useNotification.js'
import ListingCard from '../../components/listings/ListingCard.jsx'
import ListingDetailModal from '../../components/listings/ListingDetailModal.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import Button from '../../components/ui/Button.jsx'
import { IconTrash, IconEdit } from '../../components/ui/Icons.jsx'

export default function MyListings() {
  const { user } = useAuth()
  const { listings, removeListing } = useListings()
  const { notify } = useNotification()
  const navigate = useNavigate()

  const [detail, setDetail] = useState(null)

  const mine = listings.filter(l => l.farmerId === user.id)

  const handleDelete = (id) => {
    if (!window.confirm('Remove this listing?')) return
    removeListing(id)
    notify('Listing removed.', 'success')
  }

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">My Listings</div>
          <div className="section-sub">{mine.length} products listed</div>
        </div>
        <Button variant="primary" onClick={() => navigate('/farmer/listings/add')}>+ Add Listing</Button>
      </div>

      {mine.length === 0 ? (
        <EmptyState icon="🌱" title="No listings yet"
          description="Start by adding your first crop to attract traders."
          action={<Button variant="primary" onClick={() => navigate('/farmer/listings/add')}>Add First Listing</Button>} />
      ) : (
        <div className="grid-3">
          {mine.map(l => (
            <div key={l.id} style={{ position:'relative' }}>
              <ListingCard listing={l} onView={() => setDetail(l)} />
              {/* Edit / Delete overlay */}
              <div style={{ display:'flex', gap:6, padding:'0 16px 16px' }}>
                <button className="btn btn-ghost btn-sm" style={{ flex:1 }} onClick={() => navigate(`/farmer/listings/edit/${l.id}`)}>
                  <IconEdit size={14} /> Edit
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(l.id)}>
                  <IconTrash size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ListingDetailModal open={!!detail} onClose={() => setDetail(null)} listing={detail} />
    </div>
  )
}