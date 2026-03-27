import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR, formatDate } from '../../lib/utils.js'

export default function MyBids() {
  const { user, isDemoUser, userBids, userTransactions, listings } = useAuth()

  const [bids, setBids] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    const fetchBids = async () => {
      try {
        if (isDemoUser) {
          if (!cancelled) {
            setBids(userBids || [])
            setLoading(false)
          }
          return
        }

        if (!user?.supabaseId && !user?.id) {
          if (!cancelled) setLoading(false)
          return
        }

        const traderId = user.supabaseId || user.id

        const { data, error } = await supabase
          .from('bids')
          .select('*, listings (id, crop, quantity_kg, price_per_kg, farmer_name, farmer_id, location)')
          .eq('trader_id', traderId)
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error fetching bids:', error.message)
          if (!cancelled) setBids([])
        } else {
          if (!cancelled) setBids(data || [])
        }
      } catch (err) {
        console.error('Unexpected error:', err)
        if (!cancelled) setBids([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchBids()
    const timer = setInterval(fetchBids, 8000)
    window.addEventListener('focus', fetchBids)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('focus', fetchBids)
    }
  }, [user?.id, user?.supabaseId, isDemoUser, userBids])

  // Derive "completed" state from transactions instead of expecting bids.status to change.
  // A bid stays accepted/rejected in DB; completion is a transaction state (released/settled).
  const txnByListing = (userTransactions || []).reduce((acc, t) => {
    const listingId = t.listing_id
    if (listingId) acc[listingId] = t
    return acc
  }, {})

  const BADGE = {
    winning: 'rgba(41,128,185,0.12)',
    leading: 'rgba(41,128,185,0.12)',
    pending: 'rgba(244,160,37,0.12)',
    accepted: 'rgba(22,163,74,0.12)',
    rejected: 'rgba(220,38,38,0.10)',
    completed: 'rgba(22,163,74,0.12)',
  }

  const BADGE_CLR = {
    winning: '#2980b9',
    leading: '#2980b9',
    pending: '#f4a025',
    accepted: '#16a34a',
    rejected: '#dc2626',
    completed: '#16a34a',
  }

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 300,
        }}
      >
        Loading bids…
      </div>
    )
  }

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">My Bids</div>
          <div className="section-sub">
            {bids.length} bid{bids.length !== 1 ? 's' : ''} placed
          </div>
        </div>
      </div>

      {bids.length === 0 ? (
        <EmptyState
          icon="🔨"
          title="No bids placed yet"
          description="Browse listings and place your first bid."
        />
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Farmer</th>
                <th>Qty</th>
                <th>My Bid</th>
                <th>Current Best</th>
                <th>Est. Total</th>
                <th>Status</th>
                <th>Placed On</th>
              </tr>
            </thead>
            <tbody>
              {bids.map((b) => {
                const listing = listings?.find(
                  (l) => l.id === b.listing_id || l.id === b.listingId
                )

                const txn = txnByListing[b.listing_id]
                const escrowStatus = String(txn?.escrow_status || '').toLowerCase()
                const txnStatus = String(txn?.status || '').toLowerCase()
                const isCompleted = ['released', 'settled', 'completed'].includes(escrowStatus) || ['settled', 'completed'].includes(txnStatus)
                const displayStatus = isCompleted ? 'completed' : (String(b.status || 'pending').toLowerCase())

                const qty = parseInt(listing?.quantity || 0)
                const unit = listing?.unit || 'kg'
                const myAmount = b.amount || b.bid_amount || 0

                const currentBest =
                  listing?.currentBid ||
                  listing?.pricePerUnit ||
                  listing?.price_per_kg ||
                  0

                return (
                  <tr key={b.id}>
                    <td>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        {listing?.image && (
                          <img
                            src={listing.image}
                            alt={listing.crop}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 8,
                              objectFit: 'cover',
                            }}
                          />
                        )}

                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {listing?.crop ||
                              listing?.crop_name ||
                              b.crop ||
                              'Produce'}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: 'var(--muted)',
                            }}
                          >
                            {listing?.location || '—'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td style={{ color: 'var(--muted)' }}>
                      {listing?.farmerName ||
                        listing?.farmer_name ||
                        '—'}
                    </td>

                    <td style={{ color: 'var(--muted)' }}>
                      {qty} {unit}
                    </td>

                    <td>
                      <span
                        style={{
                          fontFamily: "'Syne',sans-serif",
                          fontWeight: 800,
                          color: 'var(--secondary)',
                          fontSize: 16,
                        }}
                      >
                        {formatINR(myAmount)}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--muted)',
                        }}
                      >
                        /{unit}
                      </span>
                    </td>

                    <td>
                      <span
                        style={{
                          fontFamily: "'Syne',sans-serif",
                          fontWeight: 800,
                          color: 'var(--primary)',
                          fontSize: 16,
                        }}
                      >
                        {formatINR(currentBest)}
                      </span>
                    </td>

                    <td style={{ fontWeight: 600 }}>
                      {formatINR(myAmount * qty)}
                    </td>

                    <td>
                      <span
                        style={{
                          padding: '5px 12px',
                          borderRadius: 99,
                          background:
                            BADGE[displayStatus] || BADGE.pending,
                          color:
                            BADGE_CLR[displayStatus] || '#f4a025',
                          fontSize: 12,
                          fontWeight: 700,
                          textTransform: 'capitalize',
                        }}
                      >
                        {displayStatus}
                      </span>
                    </td>

                    <td
                      style={{
                        fontSize: 12,
                        color: '#9ca3af',
                      }}
                    >
                      {formatDate(
                        b.createdAt || b.created_at
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
