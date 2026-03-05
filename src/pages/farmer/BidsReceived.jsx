// src/pages/farmer/BidsReceived.jsx
import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { formatINR } from '../../lib/utils.js'
import EmptyState from '../../components/ui/EmptyState.jsx'

const MOCK_BIDS = [
  { id:'b1', listingCrop:'Organic Tomatoes', traderName:'Arjun Mehta', amount:58, status:'pending',  createdAt:new Date().toISOString() },
  { id:'b2', listingCrop:'Basmati Rice',     traderName:'Sneha Gupta', amount:87, status:'accepted', createdAt:new Date(Date.now()-86400000).toISOString() },
]

export default function BidsReceived() {
  const { user, isDemoUser } = useAuth()
  const [bids, setBids] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBids = async () => {

      /* ✅ DEMO MODE */
      if (isDemoUser) {
        setBids(MOCK_BIDS)
        setLoading(false)
        return
      }

      /* ✅ SAFETY CHECK */
      if (!user?.supabaseId) {
        setLoading(false)
        return
      }

      try {
        /* 1️⃣ Get farmer listings first */
        const { data: listings, error: listingError } = await supabase
          .from('listings')
          .select('id')
          .eq('farmer_id', user.supabaseId)

        if (listingError) throw listingError

        const listingIds = listings?.map(l => l.id) || []

        if (listingIds.length === 0) {
          setBids([])
          setLoading(false)
          return
        }

        /* 2️⃣ Now fetch bids using array */
        const { data: bidsData, error: bidsError } = await supabase
          .from('bids')
          .select('*, listings(crop_name)')
          .in('listing_id', listingIds)
          .order('created_at', { ascending: false })

        if (bidsError) throw bidsError

        setBids(bidsData || [])

      } catch (err) {
        console.error('Error fetching bids:', err.message)
      }

      setLoading(false)
    }

    fetchBids()

  }, [user?.supabaseId, isDemoUser])

  /* ✅ ACCEPT */
  const accept = async (id) => {
    if (isDemoUser) {
      setBids(p => p.map(b => b.id === id ? { ...b, status:'accepted' } : b))
      return
    }

    await supabase.from('bids').update({ status:'accepted' }).eq('id', id)
    setBids(p => p.map(b => b.id === id ? { ...b, status:'accepted' } : b))
  }

  /* ✅ REJECT */
  const reject = async (id) => {
    if (isDemoUser) {
      setBids(p => p.map(b => b.id === id ? { ...b, status:'rejected' } : b))
      return
    }

    await supabase.from('bids').update({ status:'rejected' }).eq('id', id)
    setBids(p => p.map(b => b.id === id ? { ...b, status:'rejected' } : b))
  }

  const BADGE = {
    pending:'rgba(244,160,37,0.12)',
    accepted:'rgba(22,163,74,0.12)',
    rejected:'rgba(220,38,38,0.10)',
  }

  const BADGE_COLOR = {
    pending:'#f4a025',
    accepted:'#16a34a',
    rejected:'#dc2626',
  }

  if (loading)
    return (
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:300, color:'#9ca3af' }}>
        Loading bids…
      </div>
    )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:900 }}>
          Bids Received
        </h2>
        <p style={{ color:'#6b7280', fontSize:14 }}>
          {bids.length} bid{bids.length !== 1 ? 's' : ''} on your listings
        </p>
      </div>

      {bids.length === 0 ? (
        <div style={{ background:'#fff', borderRadius:16, border:'1px solid #e5e7eb' }}>
          <EmptyState
            icon="🤝"
            title="No bids yet"
            description="Bids from traders will appear here once you have active listings."
          />
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          {bids.map(b => (
            <div key={b.id} style={{
              background:'#fff',
              borderRadius:14,
              padding:'18px 22px',
              border:'1px solid #e5e7eb',
              display:'flex',
              alignItems:'center',
              gap:16
            }}>
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:700, fontSize:16 }}>
                  {b.listings?.crop_name || 'Produce'}
                </div>
                <div style={{ fontSize:13, color:'#6b7280' }}>
                  {b.trader_name || 'Trader'} · {new Date(b.created_at).toLocaleDateString('en-IN')}
                </div>
              </div>

              <div style={{ fontWeight:900, fontSize:20, color:'#1a4d2e' }}>
                {formatINR(b.bid_amount)}/kg
              </div>

              <div style={{
                padding:'4px 12px',
                borderRadius:99,
                background:BADGE[b.status] || BADGE.pending,
                color:BADGE_COLOR[b.status] || '#f4a025',
                fontSize:12,
                fontWeight:700,
                textTransform:'capitalize'
              }}>
                {b.status}
              </div>

              {b.status === 'pending' && (
                <div style={{ display:'flex', gap:8 }}>
                  <button onClick={() => accept(b.id)}>✅ Accept</button>
                  <button onClick={() => reject(b.id)}>✕ Reject</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}