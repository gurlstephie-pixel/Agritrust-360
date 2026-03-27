// Agritrust 360/src/services/transactionService.js
import { supabase } from '../lib/supabase.js'
import { computePayouts } from '../lib/utils.js'

export async function createTransaction({ listingId, winningBidId, farmerId, traderId, totalAmount }) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { deposit, farmer, logistics, platform } = computePayouts(totalAmount)
  return supabase.from('transactions').insert({
    listing_id:        listingId,
    winning_bid_id:    winningBidId,
    farmer_id:         farmerId,
    trader_id:         traderId,
    total_amount:      totalAmount,
    deposit_amount:    deposit,
    farmer_payout:     farmer,
    logistics_payout:   logistics,
    platform_fee:      platform,
    status:            'pending_deposit',
  }).select().single()
}

export async function updateTransactionStatus(id, status) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase.from('transactions').update({ status }).eq('id', id).select().single()
}

export async function assignlogistics(transactionId, logisticsId) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase.from('transactions')
    .update({ logistics_id: logisticsId, status: 'logistics_assigned' })
    .eq('id', transactionId).select().single()
}

export async function fetchTransactionsByUser(userId, role) {
  if (!supabase) return { data: [] }
  const col = `${role}_id`
  return supabase
    .from('transactions')
    .select(`*, listings(crop,quantity,unit), farmer:profiles!farmer_id(name), trader:profiles!trader_id(name), logistics:profiles!logistics_id(name)`)
    .eq(col, userId)
    .order('created_at', { ascending: false })
}

export async function logTimelineEvent({ transactionId, event, actorId, notes }) {
  if (!supabase) return
  await supabase.from('timeline_events').insert({
    transaction_id: transactionId,
    event,
    actor_id: actorId,
    notes,
  })
}