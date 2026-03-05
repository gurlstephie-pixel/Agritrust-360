// Agritrust 360/src/services/authService.js
import { supabase } from '../lib/supabase.js'

export async function loginWithEmail(email, password) {
  if (!supabase) return { error: 'Supabase not configured.' }
  return supabase.auth.signInWithPassword({ email, password })
}

export async function registerUser(email, password, name, role) {
  if (!supabase) return { error: 'Supabase not configured.' }
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) return { error }
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({ id: data.user.id, name, role })
  return { data, error: profileError }
}

export async function logoutUser() {
  if (!supabase) return
  await supabase.auth.signOut()
}

export async function getProfile(userId) {
  if (!supabase) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
  return data
}