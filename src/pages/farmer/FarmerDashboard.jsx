// Agritrust 360/src/pages/farmer/FarmerDashboard.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import Button from '../../components/ui/Button.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR } from '../../lib/utils.js'

const DEMO_IDS = ['F001', 'T001', 'M001']

export default function FarmerDashboard() {
  const { user, userListings, userBids } = useAuth()
  const navigate = useNavigate()

  const isDemoUser = DEMO_IDS.includes(user?.id)

  // Real DB data for registered users
  const [dbListings, setDbListings] = useState(null)
  const [dbBids,     setDbBids]     = useState(null)
  const [dbLoading,  setDbLoading]  = useState(false)

  useEffect(() => {
    if (isDemoUser || !supabase || !user?.id) return

    setDbLoading(true)
    supabase
      .from('listings')
      .select('*')
      .eq('farmer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        const mapped = (data || []).map(l => ({
          id:          l.id,
          farmerId:    l.farmer_id,
          farmerName:  l.farmer_name,
          crop:        l.crop,
          quantity:    l.quantity,
          unit:        l.unit,
          pricePerUnit:l.price_per_unit,
          quality:     l.quality_grade,
          location:    l.location,
          status:      l.status || 'active',
          currentBid:  l.current_bid || 0,
          bidCount:    l.bid_count   || 0,
          image:       l.image_url   || l.images?.[0],
          images:      l.images      || [],
          createdAt:   l.created_at,
        }))
        setDbListings(mapped)

        if (mapped.length > 0) {
          supabase.from('bids').select('*').in('listing_id', mapped.map(l=>l.id))
            .then(({ data: bData }) => {
              setDbBids((bData||[]).map(b=>({
                id:        b.id,
                listingId: b.listing_id,
                traderId:  b.trader_id,
                traderName:b.trader_name || 'Trader',
                amount:    b.amount,
                status:    b.status,
                createdAt: b.created_at,
              })))
            })
        } else {
          setDbBids([])
        }
        setDbLoading(false)
      })
      .catch(() => setDbLoading(false))
  }, [user?.id, isDemoUser])

  // Use DB data for real users, context mock data for demo users
  const mine   = isDemoUser ? userListings   : (dbListings ?? [])
  const myBids = isDemoUser ? userBids       : (dbBids     ?? [])
  const active = mine.filter(l => l.status === 'active' || l.status === 'bidding')
  const totalEarned = mine
    .filter(l => l.status === 'sold')
    .reduce((s, l) => s + parseFloat(l.currentBid || l.pricePerUnit || 0) * parseFloat(l.quantity || 0), 0)

  if (dbLoading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:320, color:'var(--muted)' }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:36, marginBottom:12 }}>🌾</div>
        Loading your farm data...
      </div>
    </div>
  )

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:'var(--dark)' }}>
          Good morning, {user?.name?.split(' ')[0] || 'Farmer'}! 🌤️
        </h2>
        <p style={{ color:'var(--muted)', marginTop:4, fontSize:14 }}>
          {isDemoUser ? 'You are viewing demo data.' : 'Here\'s your live farm activity.'}
        </p>
      </div>

      <div className="grid-4" style={{ marginBottom:28 }}>
        <StatCard icon="📦" label="Total Listings" value={mine.length}     sub="all produce"   color="var(--primary)"   />
        <StatCard icon="🔴" label="Active/Live"    value={active.length}   sub="accepting bids" color="var(--secondary)" />
        <StatCard icon="💬" label="Bids Received"  value={myBids.length}   sub="from traders"  color="var(--info)"      />
        <StatCard icon="💰" label="Total Earned"   value={totalEarned > 0 ? formatINR(totalEarned) : '₹0'} sub="from sales" color="var(--purple)" />
      </div>

      <div className="grid-2">
        {/* Listings */}
        <div className="card card-p">
          <div className="section-header">
            <div className="section-title" style={{ fontSize:16 }}>My Listings</div>
            <Button variant="ghost" size="sm" onClick={()=>navigate('/farmer/listings')}>View All</Button>
          </div>

          {mine.length === 0 ? (
            <EmptyState icon="🌱" title="No listings yet"
              action={<Button variant="primary" size="sm" onClick={()=>navigate('/farmer/listings/add')}>+ Add First Listing</Button>} />
          ) : mine.slice(0,5).map(l=>(
            <div key={l.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 0', borderBottom:'1px solid var(--border)' }}>
              <img src={l.image||'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=100'} alt={l.crop}
                style={{ width:46, height:46, borderRadius:10, objectFit:'cover', flexShrink:0 }}
                onError={e=>{e.target.src='https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=100'}} />
              <div style={{ flex:1 }}>
                <div style={{ fontWeight:600, fontSize:14 }}>{l.crop}</div>
                <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>{l.quantity} {l.unit} · {formatINR(l.currentBid||l.pricePerUnit)}/{l.unit}</div>
              </div>
              <span className={`badge ${l.status==='bidding'?'badge-amber':l.status==='sold'?'badge-blue':'badge-green'}`}>
                {l.status==='bidding'?'🔴 Live':l.status}
              </span>
            </div>
          ))}

          <div style={{ marginTop:16 }}>
            <Button variant="primary" size="sm" onClick={()=>navigate('/farmer/listings/add')}>+ Add New Listing</Button>
          </div>
        </div>

        {/* Bids */}
        <div className="card card-p">
          <div className="section-header">
            <div className="section-title" style={{ fontSize:16 }}>Recent Bids</div>
            <Button variant="ghost" size="sm" onClick={()=>navigate('/farmer/bids')}>View All</Button>
          </div>

          {myBids.length === 0 ? (
            <EmptyState icon="🔨" title="No bids yet" description="Traders will bid once your listings are live." />
          ) : myBids.slice(0,5).map(b=>{
            const l = mine.find(li=>li.id===(b.listingId||b.listing_id))
            return (
              <div key={b.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 0', borderBottom:'1px solid var(--border)' }}>
                <div style={{ width:40, height:40, borderRadius:10, background:'rgba(244,160,37,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>🔨</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:600, fontSize:14 }}>{l?.crop||'Listing'}</div>
                  <div style={{ fontSize:12, color:'var(--muted)', marginTop:2 }}>
                    {b.traderName||b.trader_name||'Trader'}
                  </div>
                </div>
                <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:16 }}>
                  {formatINR(b.amount)}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}