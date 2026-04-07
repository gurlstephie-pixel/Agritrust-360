// Agritrust 360/src/context/AuthContext.jsx
import { createContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import {
  MOCK_LISTINGS,
  MOCK_BIDS,
  MOCK_TRANSACTIONS
} from '../lib/constants.js'

export const AuthContext = createContext(null)

/* ---------------- DEMO USERS ---------------- */

const DEMO_MAP = {
  'farmer@demo.com':    { id: 'F001', role: 'farmer',    name: 'Rajan Patel' },
  'trader@demo.com':    { id: 'T001', role: 'trader',    name: 'Arjun Mehta' },
  'logistics@demo.com': { id: 'M001', role: 'logistics', name: 'Priya Sharma' },
}

const DEMO_IDS = ['F001', 'T001', 'M001']

function normalizeRole(role) {
  if (!role) return 'farmer'
  const lower = String(role).trim().toLowerCase()
  if (lower === 'mediator') return 'logistics'
  return lower
}

function normalizeMockListing(listing) {
  const farmerId = listing.farmer_id || listing.farmerId
  const farmerName = listing.farmer_name || listing.farmerName
  const quantity = Number(listing.quantity_kg || listing.quantity || 0)
  const price = Number(listing.price_per_kg || listing.pricePerUnit || 0)
  const currentBid = Number(listing.current_bid || listing.currentBid || 0)
  const bidCount = Number(listing.bid_count || listing.bidCount || 0)

  return {
    ...listing,
    id: String(listing.id),
    farmer_id: farmerId,
    farmerId,
    farmer_name: farmerName,
    farmerName,
    quantity_kg: quantity,
    quantity,
    price_per_kg: price,
    pricePerUnit: price,
    current_bid: currentBid,
    currentBid,
    bid_count: bidCount,
    bidCount,
    image_url: listing.image_url || listing.image || '',
    created_at: listing.created_at || listing.createdAt || new Date().toISOString(),
    location: listing.location || 'Unknown location',
  }
}

function normalizeMockBid(bid, listings = []) {
  const listingId = String(bid.listing_id || bid.listingId || '')
  const listing = listings.find((item) => String(item.id) === listingId)
  const traderId = bid.trader_id || bid.traderId
  const amount = Number(bid.amount || bid.bid_amount || 0)

  return {
    ...bid,
    id: String(bid.id),
    listing_id: listingId,
    listingId,
    trader_id: traderId,
    traderId,
    trader_name: bid.trader_name || bid.traderName || '',
    traderName: bid.trader_name || bid.traderName || '',
    bid_amount: amount,
    amount,
    created_at: bid.created_at || bid.createdAt || bid.time || new Date().toISOString(),
    listing_crop: bid.listing_crop || listing?.crop || bid.crop || '',
    listings: listing || bid.listings || null,
  }
}

function normalizeMockTransaction(tx) {
  return {
    ...tx,
    id: String(tx.id),
    farmer_id: tx.farmer_id || tx.farmerId,
    farmerId: tx.farmer_id || tx.farmerId,
    trader_id: tx.trader_id || tx.traderId,
    traderId: tx.trader_id || tx.traderId,
    logistics_id: tx.logistics_id || tx.logisticsId,
    logisticsId: tx.logistics_id || tx.logisticsId,
    created_at: tx.created_at || tx.createdAt || new Date().toISOString(),
  }
}

function demoFarmerListings(listings, demoId) {
  const mine = listings.filter((l) => l.farmer_id === demoId || l.farmerId === demoId)
  if (mine.length > 0) return mine
  return listings.filter((l) => ['active', 'bidding'].includes(String(l.status || '').toLowerCase()))
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // We'll manage these per-user in state (especially important for demo)
  const [listings, setListings] = useState([])
  const [bids, setBids] = useState([])
  const [transactions, setTransactions] = useState([])

  /* ---------------- SESSION INIT ---------------- */

  useEffect(() => {
    const stored = sessionStorage.getItem('agri_mock_user')
    if (stored) {
      const parsed = JSON.parse(stored)
      initializeDemoUser(parsed)
      setLoading(false)
      return
    }

    if (!supabase) {
      console.warn("Supabase not initialized")
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) loadProfile(session.user)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) loadProfile(session.user)
      else resetAuthState()
    })

    return () => subscription.unsubscribe()
  }, [])

  /* ---------------- DEMO INITIALIZATION ---------------- */

  function initializeDemoUser(demoData) {
    const role = normalizeRole(demoData.role)
    const normalizedListings = MOCK_LISTINGS.map(normalizeMockListing)
    const normalizedBids = MOCK_BIDS.map((bid) => normalizeMockBid(bid, normalizedListings))
    const normalizedTransactions = MOCK_TRANSACTIONS.map(normalizeMockTransaction)

    setUser({
      id: demoData.id,
      supabaseId: null,
      name: demoData.name,
      email: demoData.email || `${role}@demo.com`,
      role,
    })

    // Role-specific mock data (prevents showing farmer listings to trader, etc.)
    if (role === 'farmer') {
      setListings(normalizedListings)
      setBids(normalizedBids)
      setTransactions(normalizedTransactions.filter(t => t.farmer_id === demoData.id || t.farmerId === demoData.id))
    } else if (role === 'trader') {
      setListings(normalizedListings)
      setBids(normalizedBids.filter(b => b.trader_id === demoData.id || b.traderId === demoData.id))
      setTransactions(normalizedTransactions.filter(t => t.trader_id === demoData.id || t.traderId === demoData.id))
    } else if (role === 'logistics') {
      setListings(normalizedListings)
      setBids([])
      setTransactions(normalizedTransactions.filter(t => t.logistics_id === demoData.id || t.logisticsId === demoData.id))
    }
  }

  /* ---------------- PROFILE LOAD (REAL USERS ONLY) ---------------- */

  async function loadProfile(authUser) {
    if (DEMO_IDS.includes(authUser?.id)) {
      // Should never reach here for demo — safety guard
      return
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle()

      if (error) throw error

      applyUser(authUser, profile || {})

      if (!profile) {
        await supabase.from('profiles').upsert({
          id: authUser.id,
          name: authUser.email.split('@')[0],
          email: authUser.email,
          role: normalizeRole(authUser?.user_metadata?.role || 'farmer') // prefer auth metadata role if available
        })
      }
    } catch (err) {
      console.error('Profile error:', err)
      applyUser(authUser, {})
    } finally {
      setLoading(false)
    }
  }

  function applyUser(authUser, profile) {
    const resolvedRole = normalizeRole(
      profile?.role || authUser?.user_metadata?.role || 'farmer'
    )

    setUser({
      ...profile, // keep extra profile fields
      id: authUser.id,
      supabaseId: authUser.id,
      name: profile?.name || authUser.email.split('@')[0],
      email: authUser.email,
      role: resolvedRole, // must come AFTER spread so it isn't overwritten
    })

    setListings([])
    setBids([])
    setTransactions([])
  }


  function resetAuthState() {
    setUser(null)
    setListings([])
    setBids([])
    setTransactions([])
    setLoading(false)
    sessionStorage.removeItem('agri_mock_user')
  }

  /* ---------------- LOGIN ---------------- */

  async function login(email, password) {
    if (!email || !password) {
      return { error: 'Email and password required' }
    }

    // Demo login
    if (DEMO_MAP[email]) {
      const demo = {
        id: DEMO_MAP[email].id,
        role: DEMO_MAP[email].role,
        name: DEMO_MAP[email].name,
        email,
      }
      sessionStorage.setItem('agri_mock_user', JSON.stringify(demo))
      initializeDemoUser(demo)
      return { data: demo }
    }

    // Real login
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      console.error('[Auth] Login error:', error.message)
      return { error: error.message }
    }

    if (data.user) {
      await loadProfile(data.user)
    }

    return { data: data.user }
  }

  /* ---------------- SIGN OUT ---------------- */

  async function signOut() {
    try {
      if (supabase) await supabase.auth.signOut()
    } catch (err) {
      console.error('Sign out error:', err)
    }

    resetAuthState()
  }

  /* ---------------- DERIVED VALUES ---------------- */

  const isDemoUser = DEMO_IDS.includes(user?.id)

  // Use correct column names (most Supabase apps use snake_case)
  const userListings = isDemoUser && user?.role === 'farmer'
    ? listings
    : listings.filter(l => l.farmer_id === user?.id || l.farmerId === user?.id)

  const userBids = isDemoUser && user?.role === 'trader'
    ? bids
    : bids.filter(b => b.trader_id === user?.id || b.traderId === user?.id)
  const userTransactions = transactions.filter(t =>
    t.farmer_id === user?.id    || t.farmerId === user?.id ||
    t.trader_id  === user?.id   || t.traderId  === user?.id ||
    t.logistics_id === user?.id || t.logisticsId === user?.id
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signOut,
        isDemoUser,

        listings,
        setListings,
        bids,
        setBids,
        transactions,
        setTransactions,

        userListings,
        userBids,
        userTransactions,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
