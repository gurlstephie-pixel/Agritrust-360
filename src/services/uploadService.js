// src/services/uploadService.js
import { supabase } from '../lib/supabase.js'

const BUCKET = 'listing-images'

/**
 * Upload a File object to Supabase Storage
 * @param {File}   file     - The File from <input type="file">
 * @param {string} folder   - Subfolder: 'crops' | 'farms'
 * @returns {{ url: string|null, error: string|null }}
 */
export async function uploadImage(file, folder = 'crops') {
  if (!supabase) return { error: 'Supabase not configured.', url: null }
  if (!file)     return { error: 'No file provided.', url: null }

  // Validate file type
  const allowed = ['image/jpeg','image/png','image/webp','image/gif']
  if (!allowed.includes(file.type)) {
    return { error: 'Only JPG, PNG, or WebP images are allowed.', url: null }
  }

  // Validate file size (max 5 MB)
  if (file.size > 5 * 1024 * 1024) {
    return { error: 'Image must be smaller than 5 MB.', url: null }
  }

  const ext  = file.name.split('.').pop()
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { cacheControl: '3600', upsert: false })

  if (error) return { error: error.message, url: null }

  const { data: { publicUrl } } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(data.path)

  return { error: null, url: publicUrl }
}

export async function deleteImage(path) {
  if (!supabase) return
  await supabase.storage.from(BUCKET).remove([path])
}