// Agritrust 360/src/services/logisticsService.js
import { supabase } from '../lib/supabase.js'

/** Fetch available logisticss (for auto-assign) */
export async function fetchAvailablelogisticss() {
  if (!supabase) return { data: [] }
  return supabase
    .from('profiles')
    .select('*')
    .eq('role', 'logistics')
    .order('rating', { ascending: false })
}

/** Confirm delivery and trigger payouts */
export async function confirmDelivery(transactionId) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase
    .from('transactions')
    .update({ status: 'delivered' })
    .eq('id', transactionId)
    .select().single()
}

/** Settle all payments after delivery */
export async function settlePayments(transactionId) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase
    .from('transactions')
    .update({ status: 'settled' })
    .eq('id', transactionId)
    .select().single()
}