// src/pages/trader/BrowseCrops.jsx

import { useState, useContext } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { NotificationContext } from '../../context/NotificationContext.jsx'

export default function BrowseCrops() {
  const { user, isDemoUser, listings } = useAuth()
  const { notify } = useContext(NotificationContext)

  const [search, setSearch] = useState('')
  const [selectedListing, setSelectedListing] = useState(null)
  const [bidAmount, setBidAmount] = useState('')
  const [loading, setLoading] = useState(false)
  // Optimistic local overrides so bid count / current bid updates immediately in UI
  const [overrideById, setOverrideById] = useState({})

  const getEffectivePricePerKg = (l) => {
    const o = overrideById[l?.id]
    const bid = Number(o?.current_bid ?? l?.current_bid ?? 0)
    const base = Number(l?.price_per_kg ?? 0)
    // If no bids yet (0), show base listing price instead of 0
    return bid > 0 ? bid : base
  }

  // Filter listings
  const filtered = listings.filter(l => {
    const crop = (l.crop || '').toLowerCase()
    const location = (l.location || '').toLowerCase()
    const farmer = (l.farmer_name || l.farmerName || '').toLowerCase()
    const q = search.toLowerCase()
    return crop.includes(q) || location.includes(q) || farmer.includes(q)
  })

  const openBidModal = (listing) => {
    setSelectedListing(listing)
    // Pre-fill with a slightly higher bid suggestion
    const current = getEffectivePricePerKg(listing)
    setBidAmount(String(Math.round(current + 2)))
  }

  const closeBidModal = () => {
    setSelectedListing(null)
    setBidAmount('')
  }

  const placeBid = async () => {
    const amount = Number(bidAmount)
    if (isNaN(amount) || amount <= 0) {
      notify('Please enter a valid bid amount greater than 0.', 'error')
      return
    }

    const currentPrice = getEffectivePricePerKg(selectedListing)
    if (amount <= currentPrice) {
      notify(`Bid must be higher than current price (₹${currentPrice}/kg).`, 'warning')
      return
    }

    setLoading(true)

    try {
      if (isDemoUser) {
        await new Promise(r => setTimeout(r, 800))
        notify(`Bid of ₹${amount}/kg placed successfully! (Demo mode)`, 'success')
      } else {
        const uid = user.supabaseId || user.id
        if (!uid) throw new Error('Not authenticated')

        const { error } = await supabase
          .from('bids')
          .insert({
            listing_id: selectedListing.id,
            trader_id: uid,
            trader_name: user.name || 'Trader',
            bid_amount: amount,
            status: 'pending',
            // Do NOT include 'crop' here — it doesn't exist in bids table
            created_at: new Date().toISOString(),
          })

        if (error) throw error

        // Optimistic UI update. The durable fix is a Postgres trigger on `bids`
        // that updates `listings.current_bid` + `listings.bid_count`.
        setOverrideById(prev => {
          const prevRow = prev[selectedListing.id] || {}
          const baseCount = Number(prevRow.bid_count ?? selectedListing.bid_count ?? 0)
          const baseBid = Number(prevRow.current_bid ?? selectedListing.current_bid ?? selectedListing.price_per_kg ?? 0)
          return {
            ...prev,
            [selectedListing.id]: {
              bid_count: baseCount + 1,
              current_bid: Math.max(baseBid, amount),
            },
          }
        })

        notify(`Bid of ₹${amount}/kg placed successfully!`, 'success')
      }

      closeBidModal()
    } catch (err) {
      console.error('Bid placement error:', err)
      notify(err.message || 'Failed to place bid. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Helper functions (cleaned up)
  const getCrop = l => l.crop || 'Produce'
  const getImage = l =>
    l.image_url ||
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400'
  const getPrice = l => getEffectivePricePerKg(l)
  const getQty = l => l.quantity_kg || 0
  const getBids = l => (overrideById[l.id]?.bid_count ?? l.bid_count ?? 0)
  const getFarmer = l => l.farmer_name || l.farmerName || '—'
  const getQuality = l => l.quality || 'Grade A'

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{
          fontFamily: "'Syne',sans-serif",
          fontSize: 28,
          fontWeight: 900,
          color: '#111827'
        }}>
          Browse Crops
        </h2>
        <p style={{ color: '#6b7280', fontSize: 15, marginTop: 6 }}>
          {filtered.length} listing{filtered.length !== 1 ? 's' : ''} available for bidding
        </p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 32 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Search by crop, farmer, or location…"
          style={{
            width: '100%',
            padding: '14px 18px',
            border: '1.5px solid #e5e7eb',
            borderRadius: 12,
            fontSize: 15,
            outline: 'none',
            boxSizing: 'border-box',
            background: '#fff'
          }}
        />
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div style={{
          background: '#fff',
          borderRadius: 16,
          border: '1px solid #e5e7eb',
          padding: '80px 20px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: 60, marginBottom: 16 }}>🔍</div>
          <h3 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>
            No matching crops found
          </h3>
          <p style={{ color: '#6b7280' }}>
            Try adjusting your search or check back later.
          </p>
        </div>
      )}

      {/* Listings Grid */}
      {filtered.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: 24
        }}>
          {filtered.map(l => (
            <div
              key={l.id}
              style={{
                background: '#fff',
                borderRadius: 16,
                border: '1px solid #e5e7eb',
                overflow: 'hidden',
                boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-6px)'
                e.currentTarget.style.boxShadow = '0 12px 32px rgba(0,0,0,0.12)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.06)'
              }}
            >
              {/* Image */}
              <div style={{ height: 180, background: '#f8fafc' }}>
                <img
                  src={getImage(l)}
                  alt={getCrop(l)}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                  onError={e => {
                    e.target.src = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400'
                  }}
                />
              </div>

              {/* Content */}
              <div style={{ padding: 20 }}>
                <h3 style={{
                  margin: '0 0 8px 0',
                  fontSize: 20,
                  fontWeight: 700,
                  color: '#111827'
                }}>
                  {getCrop(l)}
                </h3>

                <div style={{
                  color: '#6b7280',
                  fontSize: 14,
                  marginBottom: 16,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <span>👨‍🌾</span> {getFarmer(l)} · {l.location || '—'}
                </div>

                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 20
                }}>
                  <div>
                    <div style={{ fontSize: 28, fontWeight: 800, color: '#1e40af' }}>
                      ₹{getPrice(l)}/kg
                    </div>
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                      Qty: {getQty(l).toLocaleString()} kg
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 14, color: '#6b7280' }}>
                      {getBids(l)} bid{getBids(l) !== 1 ? 's' : ''}
                    </div>
                    <div style={{ fontSize: 13, color: '#6b7280' }}>
                      Quality: {getQuality(l)}
                    </div>
                  </div>
                </div>

                {/* Place Bid Button */}
                <button
                  onClick={() => openBidModal(l)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: '#2563eb',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: 15,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={e => e.target.style.background = '#1d4ed8'}
                  onMouseLeave={e => e.target.style.background = '#2563eb'}
                >
                  Place Bid
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bid Placement Modal */}
      {selectedListing && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={closeBidModal}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              width: '90%',
              maxWidth: '420px',
              padding: '28px',
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ marginTop: 0, fontSize: 22 }}>
              Place Bid on {getCrop(selectedListing)}
            </h3>

            <p style={{ margin: '12px 0 20px', color: '#4b5563' }}>
              Current price: ₹{getPrice(selectedListing)} /kg
            </p>

            <input
              type="number"
              step="0.01"
              min="0.01"
              value={bidAmount}
              onChange={e => setBidAmount(e.target.value)}
              placeholder="Your bid price per kg"
              style={{
                width: '100%',
                padding: '14px',
                fontSize: 16,
                border: '1px solid #d1d5db',
                borderRadius: '10px',
                marginBottom: 20,
              }}
              autoFocus
            />

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button
                onClick={closeBidModal}
                style={{
                  padding: '10px 20px',
                  background: '#f3f4f6',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontWeight: 500
                }}
              >
                Cancel
              </button>

              <button
                onClick={placeBid}
                disabled={loading || !bidAmount || Number(bidAmount) <= 0}
                style={{
                  padding: '10px 24px',
                  background: loading ? '#9ca3af' : '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                  opacity: loading || !bidAmount || Number(bidAmount) <= 0 ? 0.7 : 1
                }}
              >
                {loading ? 'Placing...' : 'Confirm Bid'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeIn {
          from { opacity:0; transform:translateY(12px) }
          to { opacity:1; transform:translateY(0) }
        }
      `}</style>
    </div>
  )
}
