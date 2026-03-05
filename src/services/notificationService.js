// Agritrust 360/src/services/notificationService.js
import { supabase } from '../lib/supabase.js'

export async function sendNotification({ userId, title, body, type = 'info' }) {
  if (!supabase) return
  await supabase.from('notifications').insert({ user_id: userId, title, body, type, read: false })
}

export async function fetchNotifications(userId) {
  if (!supabase) return { data: [] }
  return supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)
}

export async function markAllRead(userId) {
  if (!supabase) return
  await supabase.from('notifications').update({ read: true }).eq('user_id', userId)
}