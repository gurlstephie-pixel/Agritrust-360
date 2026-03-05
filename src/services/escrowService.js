import { supabase } from '../lib/supabase.js'

const ESCROW_SELECT = `
  *,
  listing:listings(id, crop, crop_name),
  trader:profiles!trader_id(id, name),
  farmer:profiles!farmer_id(id, name),
  mediator:profiles!mediator_id(id, name)
`

function roleFilter(role, userId) {
  if (!role || !userId) return null
  if (role === 'trader') return `trader_id=eq.${userId}`
  if (role === 'farmer') return `farmer_id=eq.${userId}`
  if (role === 'mediator') return `mediator_id=eq.${userId}`
  return null
}

export async function fetchEscrowsByRole({ role, userId }) {
  if (!supabase || !role || !userId) return { data: [], error: null }
  const filter = roleFilter(role, userId)
  if (!filter) return { data: [], error: null }
  return supabase
    .from('escrow_transactions')
    .select(ESCROW_SELECT)
    .or(filter)
    .order('created_at', { ascending: false })
}

export async function createEscrowAndDeductUpfront(bidId) {
  if (!supabase) return { data: null, error: new Error('Supabase not configured.') }
  return supabase.rpc('create_escrow_and_deduct_upfront', { p_bid_id: bidId })
}

export async function completeEscrowDistribution(escrowId, resolution = 'release_funds') {
  if (!supabase) return { data: null, error: new Error('Supabase not configured.') }
  return supabase.rpc('complete_escrow_distribution', {
    p_escrow_id: escrowId,
    p_resolution: resolution,
  })
}

export async function refundEscrow(escrowId, reason = null) {
  if (!supabase) return { data: null, error: new Error('Supabase not configured.') }
  return supabase.rpc('refund_escrow', {
    p_escrow_id: escrowId,
    p_reason: reason,
  })
}

export async function markEscrowDisputed(escrowId, disputeReason) {
  if (!supabase) return { data: null, error: new Error('Supabase not configured.') }
  return supabase
    .from('escrow_transactions')
    .update({ status: 'disputed', dispute_reason: disputeReason || null })
    .eq('id', escrowId)
    .select(ESCROW_SELECT)
    .single()
}

export function subscribeToEscrows({ role, userId, onChange }) {
  if (!supabase || !role || !userId) return () => {}
  const filter = roleFilter(role, userId)
  if (!filter) return () => {}
  const channel = supabase
    .channel(`escrow-${role}-${userId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'escrow_transactions',
      filter,
    }, payload => onChange?.(payload))
    .subscribe()
  return () => supabase.removeChannel(channel)
}
