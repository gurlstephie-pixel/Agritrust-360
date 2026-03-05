// src/hooks/useAuth.js
import { useContext, useEffect, useState } from 'react'
import { AuthContext } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'

const MOCK_LISTINGS = [
  { id:'mock-1', crop:'Organic Tomatoes', crop_name:'Organic Tomatoes', farmerName:'Rajan Patel', farmer_name:'Rajan Patel', farmerId:'F001', farmer_id:'F001', quantity:500, quantity_kg:500, location:'Nashik, Maharashtra', status:'bidding', currentBid:58, current_bid:58, pricePerUnit:45, price_per_kg:45, bidCount:7, bid_count:7, quality:'Grade A', image:'https://images.unsplash.com/photo-1592924353458-6d7b3d2a2d9e?w=400', image_url:'https://images.unsplash.com/photo-1592924353458-6d7b3d2a2d9e?w=400' },
  { id:'mock-2', crop:'Basmati Rice', crop_name:'Basmati Rice', farmerName:'Rajan Patel', farmer_name:'Rajan Patel', farmerId:'F001', farmer_id:'F001', quantity:2000, quantity_kg:2000, location:'Nashik, Maharashtra', status:'active', currentBid:85, current_bid:85, pricePerUnit:80, price_per_kg:80, bidCount:3, bid_count:3, quality:'Grade A', image:'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400', image_url:'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400' },
  { id:'mock-3', crop:'Alphonso Mango', crop_name:'Alphonso Mango', farmerName:'Rajan Patel', farmer_name:'Rajan Patel', farmerId:'F001', farmer_id:'F001', quantity:300, quantity_kg:300, location:'Devgad, Maharashtra', status:'active', currentBid:180, current_bid:180, pricePerUnit:160, price_per_kg:160, bidCount:1, bid_count:1, quality:'Grade A+', image:'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400', image_url:'https://images.unsplash.com/photo-1553279768-865429fa0078?w=400' },
]

const MOCK_BIDS = [
  { id:'bid-1', listingId:'mock-1', listing_id:'mock-1', crop:'Organic Tomatoes', amount:58, bid_amount:58, status:'winning', traderId:'T001', trader_id:'T001', farmerName:'Rajan Patel', location:'Nashik, Maharashtra', createdAt:new Date().toISOString() },
]

const MOCK_TRANSACTIONS = [
  { id:'txn-1', crop:'Organic Tomatoes', listing_crop:'Organic Tomatoes', amount:29000, total_amount:29000, status:'settled', farmerName:'Rajan Patel', farmer_name:'Rajan Patel', mediatorName:'Priya Sharma', mediator_name:'Priya Sharma', traderId:'T001', trader_id:'T001', farmerId:'F001', farmer_id:'F001', createdAt:new Date(Date.now()-7*86400000).toISOString() },
]

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside AuthProvider')

  const { user, isDemoUser, session, loading: authLoading } = ctx

  const [profile,          setProfile]          = useState(null)
  const [listings,         setListings]         = useState([])
  const [userBids,         setUserBids]         = useState([])
  const [userTransactions, setUserTransactions] = useState([])

  useEffect(() => {
    if (!user?.id || authLoading) return

    // ✅ FIXED: Use maybeSingle() instead of single() to prevent 406 error
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.supabaseId || user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error('Profile:', error.message)
        setProfile(data)
      })

    if (isDemoUser) {
      setListings(MOCK_LISTINGS)
      setUserBids(MOCK_BIDS)
      setUserTransactions(MOCK_TRANSACTIONS)
      return
    }

    supabase
      .from('listings')
      .select('*')
      .in('status', ['active','bidding'])
      .order('created_at',{ ascending:false })
      .limit(50)
      .then(({ data, error }) => {
        if (error) console.error('Listings:', error.message)
        setListings(data || [])
      })

    supabase
      .from('bids')
      .select('*')
      .eq('trader_id', user.supabaseId || user.id)
      .order('created_at',{ ascending:false })
      .then(({ data, error }) => {
        if (error) console.error('Bids:', error.message)
        setUserBids(data || [])
      })

    supabase
      .from('transactions')
      .select('*')
      .or(`trader_id.eq.${user.supabaseId || user.id},farmer_id.eq.${user.supabaseId || user.id}`)
      .order('created_at',{ ascending:false })
      .then(({ data, error }) => {
        if (error) console.error('Transactions:', error.message)
        setUserTransactions(data || [])
      })

  }, [user?.id, isDemoUser, authLoading])

  return {
    ...ctx,
    profile,
    listings,
    userBids,
    userTransactions,
    isLoading: authLoading
  }
}