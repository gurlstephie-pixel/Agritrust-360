// Agritrust 360/src/services/bidService.js
import { supabase } from '../lib/supabase.js'

export async function fetchBidsForListing(listingId) {
  if (!supabase) return { data: [] }
  return supabase
    .from('bids')
    // Avoid embedded joins here unless you have explicit FK relationships in Supabase.
    .select(`*`)
    .eq('listing_id', listingId)
    .order('bid_amount', { ascending: false })
}

export async function fetchBidsByTrader(traderId) {
  if (!supabase) return { data: [] }
  return supabase
    .from('bids')
    // listings table uses quantity_kg/price_per_kg in this project
    .select(`*, listings(id, crop, quantity_kg, price_per_kg, status)`)
    .eq('trader_id', traderId)
    .order('created_at', { ascending: false })
}

export async function placeBid({ listingId, traderId, amount }) {
  if (!supabase) return { error: 'Supabase not configured.' }
  // Insert a new bid.
  // NOTE: We intentionally do NOT update `listings.bid_count/current_bid` here because
  // many setups have RLS that blocks traders from updating listings. Prefer a DB trigger
  // on `bids` to keep listing counters in sync.
  const { data, error } = await supabase
    .from('bids')
    .insert({
      listing_id: listingId,
      trader_id: traderId,
      bid_amount: amount,
      status: 'pending',
      created_at: new Date().toISOString(),
    })
    .select()
    .single()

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
