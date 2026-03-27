import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { formatINR } from '../../lib/utils.js'

function StatCard({ icon, label, value }) {
  return (
    <div style={{ background: '#fff', padding: 20, borderRadius: 12 }}>
      <div>{icon}</div>
      <h2 style={{ margin: '8px 0 4px' }}>{value}</h2>
      <p style={{ margin: 0, color: '#6b7280' }}>{label}</p>
    </div>
  )
}

const DEMO_IDS = ['user.id', 'T001', 'M001', 'F001']

export default function FarmerDashboard() {
  const { user, userListings, userBids, userTransactions } = useAuth()
  const navigate = useNavigate()
  const isDemoUser = DEMO_IDS.includes(user?.id)

  const [dbListings, setDbListings] = useState([])
  const [dbBids, setDbBids] = useState([])
  const [dbTxns, setDbTxns] = useState([])
  const [loading, setLoading] = useState(false)

  const loadData = useCallback(async () => {
    if (isDemoUser || !user?.id) return
    const uid = user.supabaseId || user.id
    if (!uid) return

    setLoading(true)
    try {
      const { data: listings, error: lError } = await supabase
        .from('listings')
        .select('*')
        .eq('farmer_id', uid)
        .order('created_at', { ascending: false })

      if (lError) throw lError

      const mappedListings = (listings || []).map(l => ({
        id: l.id,
        crop: l.crop,
        quantity: l.quantity_kg || l.quantity || 0,
        unit: l.unit || 'kg',
        status: l.status || 'active',
        currentBid: Number(l.current_bid || 0),
        bidCount: Number(l.bid_count || 0),
      }))

      let enrichedListings = mappedListings
      if (mappedListings.length > 0) {
        const listingIds = mappedListings.map(l => l.id)
        const { data: bids, error: bError } = await supabase
          .from('bids')
          .select('*')
          .in('listing_id', listingIds)
          .order('created_at', { ascending: false })
        if (bError) throw bError
        setDbBids(bids || [])

        const bidStats = (bids || []).reduce((acc, row) => {
          const key = row.listing_id
          if (!acc[key]) acc[key] = { count: 0, max: 0 }
          acc[key].count += 1
          const amt = Number(row.bid_amount || 0)
          if (amt > acc[key].max) acc[key].max = amt
          return acc
        }, {})

        enrichedListings = mappedListings.map(l => ({
          ...l,
          bidCount: bidStats[l.id]?.count ?? l.bidCount ?? 0,
          currentBid: Math.max(Number(l.currentBid || 0), Number(bidStats[l.id]?.max || 0)),
        }))
      } else {
        setDbBids([])
      }

      setDbListings(enrichedListings)

      const { data: txns, error: tError } = await supabase
        .from('transactions')
        .select('*')
        .eq('farmer_id', uid)
        .order('created_at', { ascending: false })
      if (tError) throw tError
      setDbTxns(txns || [])
    } catch (err) {
      console.error('FarmerDashboard load error:', err)
    } finally {
      setLoading(false)
    }
  }, [isDemoUser, user?.id, user?.supabaseId])

  useEffect(() => {
    if (isDemoUser || !user?.id) return
    loadData()

    const interval = setInterval(loadData, 8000)
    const onFocus = () => loadData()
    window.addEventListener('focus', onFocus)

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
    }
  }, [isDemoUser, user?.id, loadData])

  const mine = isDemoUser ? userListings || [] : dbListings
  const myBids = isDemoUser ? userBids || [] : dbBids
  const myTxns = isDemoUser ? userTransactions || [] : dbTxns
  const bidsFromListings = mine.reduce(
    (sum, l) => sum + Number(l.bidCount || l.bid_count || 0),
    0
  )
  const bidStatValue = isDemoUser ? myBids.length : Math.max(myBids.length, bidsFromListings)

  const active = mine.filter(l => ['active', 'bidding'].includes(String(l.status || '').toLowerCase()))

  const escrowEarned = myTxns
    .filter(t => ['released', 'settled'].includes(String(t.escrow_status || t.status || '').toLowerCase()))
    .reduce((sum, t) => sum + Number(t.farmer_share || t.amount || t.total_amount || 0), 0)

  const greeting =
    new Date().getHours() < 12
      ? 'Good morning'
      : new Date().getHours() < 17
        ? 'Good afternoon'
        : 'Good evening'

  if (loading) return <div style={{ padding: 40 }}>Loading...</div>

  return (
    <div>
      <h2>{greeting}, {user?.name?.split(' ')[0] || 'Farmer'}</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
        <StatCard icon="Listings" label="Listings" value={mine.length} />
        <StatCard icon="Active" label="Active" value={active.length} />
        <StatCard icon="Bids" label="Bids" value={bidStatValue} />
        <StatCard icon="Earned" label="Earned" value={formatINR(escrowEarned)} />
      </div>

      {mine.length === 0 ? (
        <EmptyState
          icon="Seed"
          title="No listings"
          description="Add your first crop"
          action={<Button onClick={() => navigate('/farmer/listings/add')}>Add Listing</Button>}
        />
      ) : (
        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>Recent Listings</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="outline" onClick={() => navigate('/farmer/listings')}>View All</Button>
              <Button onClick={() => navigate('/farmer/listings/add')}>Add Listing</Button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
            {mine.slice(0, 6).map(l => (
              <div key={l.id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 14 }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>{l.crop || 'Unnamed Crop'}</div>
                <div style={{ color: '#6b7280', fontSize: 13, marginBottom: 8 }}>
                  {l.quantity || l.quantity_kg || 0} {l.unit || 'kg'}
                </div>
                <div style={{ fontSize: 12, color: '#374151', marginBottom: 10 }}>
                  Status: {l.status || 'active'} | Current Bid: {formatINR(l.currentBid || l.current_bid || 0)}
                </div>
                <button
                  onClick={() => navigate('/farmer/listings')}
                  style={{
                    width: '100%',
                    border: 'none',
                    borderRadius: 8,
                    background: '#166534',
                    color: '#fff',
                    padding: '8px 10px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Open Listing
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
