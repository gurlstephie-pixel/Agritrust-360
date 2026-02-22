// agriconnect/src/hooks/useAuth.js
import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext.jsx';
import { supabase } from '../lib/supabase.js';

// Optional: small mock data ONLY for demo mode
const MOCK_LISTINGS = [
  {
    id: 'mock-1',
    crop: 'Organic Tomatoes',
    farmerName: 'Rajan Patel',
    quantity: 500,
    location: 'Nashik, Maharashtra',
    status: 'bidding',
    currentBid: 58,
    bidCount: 7,
    image: 'https://images.unsplash.com/photo-1592924353458-6d7b3d2a2d9e?w=400',
  },
  // ... add 2-3 more if you want
];

const MOCK_BIDS = [
  // empty or few entries for demo
];

const MOCK_TRANSACTIONS = [
  // empty or few entries
];

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');

  const { user, isDemoUser, session, loading: authLoading } = ctx;

  const [profile, setProfile] = useState(null);
  const [listings, setListings] = useState([]);       // real listings (marketplace)
  const [userBids, setUserBids] = useState([]);       // user's own bids
  const [userTransactions, setUserTransactions] = useState([]);

  // Load profile + role-specific data once user is ready
  useEffect(() => {
    if (!user?.id || authLoading) return;

    // Fetch profile (common for all roles)
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
      .then(({ data }) => setProfile(data));

    // For demo mode → inject mock data
    if (isDemoUser) {
      setListings(MOCK_LISTINGS);
      setUserBids(MOCK_BIDS);
      setUserTransactions(MOCK_TRANSACTIONS);
      return;
    }

    // Real user → fetch real data (or leave empty)
    // Marketplace listings (visible to all traders)
    supabase
      .from('listings')
      .select('*')
      .in('status', ['active', 'bidding'])
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => setListings(data || []));

    // User's own bids
    supabase
      .from('bids')
      .select('*, listings(crop, quantity, farmer_name, image_url)')
      .eq('trader_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setUserBids(data || []));

    // User's transactions/orders
    supabase
      .from('transactions')
      .select('*')
      .eq('trader_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setUserTransactions(data || []));

  }, [user?.id, isDemoUser, authLoading]);

  return {
    ...ctx,
    profile,
    listings,             // marketplace listings
    userBids,             // only this user's bids
    userTransactions,     // only this user's orders
    isLoading: authLoading || !profile,
  };
}