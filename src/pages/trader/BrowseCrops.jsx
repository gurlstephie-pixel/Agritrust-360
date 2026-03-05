// src/pages/trader/BrowseCrops.jsx

import { useState, useContext } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { NotificationContext } from '../../context/NotificationContext.jsx'  // ✅ FIXED
import AIBidAdvisor from '../../pages/ai/AIBidAdvisor.jsx'

export default function BrowseCrops() {
  const { user, isDemoUser, listings } = useAuth()

  // ✅ Using context directly instead of useNotification hook
  const { notify } = useContext(NotificationContext)

  const [search, setSearch] = useState('')
  const [detail, setDetail] = useState(null)
  const [bidModal, setBidModal] = useState(null)
  const [bidAmt, setBidAmt] = useState('')
  const [loading, setLoading] = useState(false)

  // Filter listings
  const filtered = listings.filter(l => {
    const crop = (l.crop || l.crop_name || '').toLowerCase()
    const location = (l.location || '').toLowerCase()
    const farmer = (l.farmerName || l.farmer_name || '').toLowerCase()
    const q = search.toLowerCase()
    return crop.includes(q) || location.includes(q) || farmer.includes(q)
  })

  const openBidModal = (listing) => {
    const currentPrice =
      listing.current_bid ||
      listing.currentBid ||
      listing.price_per_unit ||
      listing.price_per_kg ||
      listing.pricePerUnit ||
      0

    setBidModal(listing)
    setBidAmt(String(Number(currentPrice) + 2))
  }

  const placeBid = async () => {
    if (!bidAmt || Number(bidAmt) <= 0) {
      notify('Enter a valid bid amount.', 'error')
      return
    }

    setLoading(true)

    try {
      if (isDemoUser) {
        await new Promise(r => setTimeout(r, 700))
        notify(`Bid of ₹${bidAmt}/kg placed! (Demo mode)`, 'success')
      } else {
        const uid = user.supabaseId || user.id

        const { error } = await supabase.from('bids').insert({
          listing_id: bidModal.id,
          trader_id: uid,
          trader_name: user.name,
          bid_amount: Number(bidAmt),
          amount: Number(bidAmt),
          status: 'pending',
          crop: bidModal.crop || bidModal.crop_name,
        })

        if (error) throw error

        notify(`Bid of ₹${bidAmt}/kg placed successfully!`, 'success')
      }

      setBidModal(null)
      setBidAmt('')
    } catch (err) {
      notify(err.message || 'Failed to place bid.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const getCrop = l => l.crop || l.crop_name || 'Produce'
  const getImage = l =>
    l.image_url ||
    l.image ||
    l.images?.[0] ||
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400'
  const getPrice = l =>
    l.current_bid ||
    l.currentBid ||
    l.price_per_unit ||
    l.price_per_kg ||
    l.pricePerUnit ||
    0
  const getQty = l => l.quantity_kg || l.quantity || 0
  const getBids = l => l.bid_count || l.bidCount || 0
  const getFarmer = l => l.farmer_name || l.farmerName || '—'
  const getQuality = l => l.quality || l.quality_grade || 'Grade A'

  return (
    <div style={{ animation: 'fadeIn 0.4s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h2 style={{
          fontFamily: "'Syne',sans-serif",
          fontSize: 24,
          fontWeight: 900,
          color: '#111827'
        }}>
          Browse Crops
        </h2>

        <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>
          {listings.length} listing{listings.length !== 1 ? 's' : ''} available for bidding
        </p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: 24 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍  Search by crop, farmer, or location…"
          style={{
            width: '100%',
            padding: '12px 16px',
            border: '1.5px solid #e5e7eb',
            borderRadius: 12,
            fontSize: 14,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div style={{
          background: '#fff',
          borderRadius: 16,
          border: '1px solid #e5e7eb',
          padding: '60px 20px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>🔍</div>
          <div style={{
            fontFamily: "'Syne',sans-serif",
            fontWeight: 800,
            fontSize: 20
          }}>
            No results
          </div>
        </div>
      )}

      {/* Listings */}
      {filtered.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 20
        }}>
          {filtered.map(l => (
            <div key={l.id}
              style={{
                background: '#fff',
                borderRadius: 16,
                border: '1px solid #e5e7eb',
                padding: 16
              }}>

              <div style={{ fontWeight: 800 }}>
                {getCrop(l)}
              </div>

              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 10 }}>
                {getFarmer(l)} · {l.location || '—'}
              </div>

              <div style={{
                fontWeight: 900,
                fontSize: 18,
                marginBottom: 12
              }}>
                ₹{getPrice(l)}/kg
              </div>

              <button
                onClick={() => openBidModal(l)}
                style={{
                  width: '100%',
                  padding: 10,
                  borderRadius: 10,
                  border: 'none',
                  background: '#2980b9',
                  color: '#fff',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}>
                Place Bid
              </button>
            </div>
          ))}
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