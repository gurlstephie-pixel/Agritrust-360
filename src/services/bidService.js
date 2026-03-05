// Agritrust 360/src/services/bidService.js
import { supabase } from '../lib/supabase.js'

export async function fetchBidsForListing(listingId) {
  if (!supabase) return { data: [] }
  return supabase
    .from('bids')
    .select(`*, profiles(name)`)
    .eq('listing_id', listingId)
    .order('amount', { ascending: false })
}

export async function fetchBidsByTrader(traderId) {
  if (!supabase) return { data: [] }
  return supabase
    .from('bids')
    .select(`*, listings(crop, quantity, unit, status)`)
    .eq('trader_id', traderId)
    .order('created_at', { ascending: false })
}

export async function placeBid({ listingId, traderId, amount }) {
  if (!supabase) return { error: 'Supabase not configured.' }
  // Mark old bids as outbid
  await supabase
    .from('bids')
    .update({ status: 'outbid' })
    .eq('listing_id', listingId)
    .eq('status', 'leading')

  // Insert new bid
  const { data, error } = await supabase
    .from('bids')
    .insert({ listing_id: listingId, trader_id: traderId, amount, status: 'leading' })
    .select().single()

  // Update listing current bid
  if (!error) {
    await supabase
      .from('listings')
      .update({ status: 'bidding' })
      .eq('id', listingId)
  }
  return { data, error }
}

/** Subscribe to new bids on a listing (Supabase Realtime) */
export function subscribeToBids(listingId, callback) {
  if (!supabase) return () => {}
  const channel = supabase
    .channel(`bids-listing-${listingId}`)
    .on('postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'bids', filter: `listing_id=eq.${listingId}` },
      callback
    )
    .subscribe()
  return () => supabase.removeChannel(channel)
}