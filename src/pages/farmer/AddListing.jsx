// src/pages/farmer/AddListing.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { useNotification } from '../../hooks/useNotification'

const CROPS = ['Tomatoes','Rice','Wheat','Onions','Potatoes','Mangoes','Bananas','Oranges','Grapes','Cotton','Sugarcane','Soybeans','Chickpeas','Lentils','Corn','Brinjal','Okra','Chillies','Garlic','Ginger']

export default function AddListing() {
  const { user, isDemoUser } = useAuth()
  const { notify } = useNotification()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)
  const [imageFile, setImageFile] = useState(null)

  const [form, setForm] = useState({
    crop_name: '',
    quantity_kg: '',
    price_per_kg: '',
    location: '',
    quality: 'Grade A',
    description: '',
    image_url: ''
  })

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.crop_name || !form.quantity_kg || !form.price_per_kg) {
      notify('Fill required fields', 'error')
      return
    }

    setLoading(true)

    try {
      let imageUrl = form.image_url

      // 🔥 Upload image if selected
      if (imageFile) {
        const fileName = `${Date.now()}-${imageFile.name}`

        const { error: uploadError } = await supabase.storage
          .from('listing-images')
          .upload(fileName, imageFile)

        if (uploadError) throw uploadError

        const { data } = supabase.storage
          .from('listing-images')
          .getPublicUrl(fileName)

        imageUrl = data.publicUrl
      }

      const uid = user.supabaseId || user.id

      const { error } = await supabase.from('listings').insert({
        farmer_id: uid,
        farmer_name: user.name,
        crop_name: form.crop_name,
        quantity_kg: Number(form.quantity_kg),
        price_per_kg: Number(form.price_per_kg),
        location: form.location,
        quality: form.quality,
        description: form.description,
        image_url: imageUrl,
        status: 'active',
        bid_count: 0
      })

      if (error) throw error

      notify('Listing added successfully!', 'success')
      navigate('/farmer/listings')

    } catch (err) {
      notify(err.message || 'Upload failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 700, margin: 'auto' }}>
      <h2>Add New Listing</h2>

      <form onSubmit={handleSubmit}>
        <select value={form.crop_name} onChange={e => set('crop_name', e.target.value)} required>
          <option value="">Select Crop</option>
          {CROPS.map(c => <option key={c}>{c}</option>)}
        </select>

        <input type="number" placeholder="Quantity (kg)"
          value={form.quantity_kg}
          onChange={e => set('quantity_kg', e.target.value)}
          required />

        <input type="number" placeholder="Price per kg"
          value={form.price_per_kg}
          onChange={e => set('price_per_kg', e.target.value)}
          required />

        <input type="text" placeholder="Location"
          value={form.location}
          onChange={e => set('location', e.target.value)} />

        {/* 🔥 FILE UPLOAD */}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files[0])}
        />

        <textarea
          placeholder="Description"
          value={form.description}
          onChange={e => set('description', e.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Uploading...' : 'Add Listing'}
        </button>
      </form>
    </div>
  )
}