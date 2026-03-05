// src/pages/farmer/MyListings.jsx

import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { useNotification } from '../../hooks/useNotification'
import { formatINR, formatDate } from '../../lib/utils.js'

export default function MyListings() {
  const { user } = useAuth()
  const { notify } = useNotification()

  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) fetchListings()
  }, [user])

  const fetchListings = async () => {
    try {
      const uid = user.supabaseId || user.id

      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('farmer_id', uid)
        .order('created_at', { ascending: false })

      if (error) throw error
      setListings(data || [])
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>

  if (!listings.length)
    return <p style={{ padding: 20 }}>No listings yet.</p>

  return (
    <div style={{ padding: 30 }}>
      <h2 style={{ marginBottom: 20 }}>My Listings</h2>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '25px'
        }}
      >
        {listings.map(listing => (
          <div
            key={listing.id}
            style={{
              background: '#fff',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            {/* IMAGE */}
            <div style={{ height: 220, background: '#f4f4f4' }}>
              {listing.image_url ? (
                <img
                  src={listing.image_url}
                  alt={listing.crop_name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                  onError={(e) => {
                    e.target.src = '/fallback.jpg'
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#999'
                  }}
                >
                  No Image
                </div>
              )}
            </div>

            {/* CONTENT */}
            <div style={{ padding: 20 }}>
              <h3 style={{ marginBottom: 10 }}>
                {listing.crop_name}
              </h3>

              <p><strong>Quantity:</strong> {listing.quantity_kg} kg</p>
              <p><strong>Price:</strong> {formatINR(listing.price_per_kg)} / kg</p>
              <p><strong>Location:</strong> {listing.location}</p>
              <p><strong>Quality:</strong> {listing.quality}</p>

              {listing.description && (
                <p style={{ marginTop: 8, color: '#555' }}>
                  {listing.description}
                </p>
              )}

              <p style={{ fontSize: 12, color: '#777', marginTop: 10 }}>
                Posted on {formatDate(listing.created_at)}
              </p>

              <p><strong>Status:</strong> {listing.status}</p>
              <p><strong>Bids:</strong> {listing.bid_count || 0}</p>

              <button
                style={{
                  marginTop: 15,
                  padding: '8px 12px',
                  background: '#e53935',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}