// Agritrust 360/src/services/listingService.js
import { supabase } from '../lib/supabase.js'

export async function fetchListings(filters = {}) {
  if (!supabase) return { data: [], error: null }
  // Avoid embedded joins unless you have explicit FK relationships declared in Supabase
  let q = supabase.from('listings').select(`*`)
  if (filters.status) q = q.eq('status', filters.status)
  if (filters.farmerId) q = q.eq('farmer_id', filters.farmerId)
  q = q.order('created_at', { ascending: false })
  return q
}

export async function createListing(listing) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase.from('listings').insert(listing).select().single()
}

export async function updateListing(id, patch) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase.from('listings').update(patch).eq('id', id).select().single()
}

export async function deleteListing(id) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase.from('listings').delete().eq('id', id)
}

export async function fetchListingById(id) {
  if (!supabase) return { data: null }
  return supabase.from('listings').select(`*`).eq('id', id).single()
}
