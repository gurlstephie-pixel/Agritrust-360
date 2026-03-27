// src/pages/farmer/AddListing.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { useNotification } from '../../hooks/useNotification'
import AIPricePredictor from '../../pages/ai/AIPricePredictor.jsx'
import AIQualityGrader from '../../pages/ai/AIQualityGrader.jsx'

const CROP_SUGGESTIONS = [
  'Tomatoes', 'Rice', 'Wheat', 'Onions', 'Potatoes', 'Mangoes', 'Bananas',
  'Oranges', 'Grapes', 'Cotton', 'Sugarcane', 'Soybeans', 'Chickpeas',
  'Lentils', 'Corn', 'Brinjal', 'Okra', 'Chillies', 'Garlic', 'Ginger',
  'Cauliflower', 'Cabbage', 'Spinach', 'Cucumber', 'Pumpkin',
]

const QUALITY_GRADES = ['Grade A+', 'Grade A', 'Grade B', 'Grade C']

const INPUT_STYLE = {
  width: '100%',
  padding: '11px 14px',
  border: '1.5px solid #e5e7eb',
  borderRadius: 11,
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  background: '#fff',
  color: '#111',
}

function parseListInput(value) {
  return String(value || '')
    .split(/[\n,]/)
    .map(item => item.trim())
    .filter(Boolean)
}

function isMissingColumnError(error) {
  const msg = String(error?.message || '').toLowerCase()
  return error?.code === '42703' || error?.code === 'PGRST204' || msg.includes('does not exist') || msg.includes('schema cache')
}

function getMissingColumnName(error) {
  const text = String(error?.message || '')
  const match = text.match(/column\s+listings\.([a-zA-Z0-9_]+)\s+does not exist/i)
  return match?.[1] || null
}

export default function AddListing() {
  const { user, isDemoUser } = useAuth()
  const { notify } = useNotification()
  const navigate = useNavigate()

  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    crop: '',
    quantity_kg: '',
    price_per_kg: '',
    location: '',
    quality: 'Grade A',
    description: '',
    image_url: '',
    image_urls_text: '',
    chemicals: '',
    pesticides: '',
    fertilizers: '',
  })

  const updateForm = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.crop?.trim()) {
      return notify('Please enter a crop name', 'error')
    }

    const qty = Number(form.quantity_kg)
    if (isNaN(qty) || qty <= 0) {
      return notify('Please enter a valid quantity (greater than 0)', 'error')
    }

    const price = Number(form.price_per_kg)
    if (isNaN(price) || price <= 0) {
      return notify('Please enter a valid price per kg (greater than 0)', 'error')
    }

    setLoading(true)

    try {
      if (isDemoUser) {
        await new Promise(resolve => setTimeout(resolve, 800))
        notify('Listing added successfully (demo mode)', 'success')
        navigate('/farmer/listings')
        return
      }

      const uid = user?.id
      if (!uid) {
        throw new Error('User not authenticated. Please sign in again.')
      }

      const additionalImages = parseListInput(form.image_urls_text)
      const primaryImage = form.image_url?.trim() || additionalImages[0] || null
      const chemicals = parseListInput(form.chemicals)
      const pesticides = parseListInput(form.pesticides)
      const fertilizers = parseListInput(form.fertilizers)

      const payload = {
        farmer_id: uid,
        farmer_name: user?.name?.trim() || 'Unknown Farmer',
        crop: form.crop.trim(),
        quantity_kg: qty,
        price_per_kg: price,
        location: form.location?.trim() || null,
        quality: form.quality || 'Grade A',
        description: form.description?.trim() || null,
        image_url: primaryImage,
        image_urls: additionalImages.length ? additionalImages : null,
        chemicals: chemicals.length ? chemicals : null,
        pesticides: pesticides.length ? pesticides : null,
        fertilizers: fertilizers.length ? fertilizers : null,
        status: 'active',
        bid_count: 0,
        current_bid: 0,
      }

      let insertPayload = { ...payload }
      let { error } = await supabase.from('listings').insert(insertPayload)
      let missingColumnsDropped = false
      let attempts = 0

      while (error && isMissingColumnError(error) && attempts < 6) {
        const missingColumn = getMissingColumnName(error)
        if (!missingColumn || !(missingColumn in insertPayload)) break

        delete insertPayload[missingColumn]
        missingColumnsDropped = true
        attempts += 1

        const retry = await supabase.from('listings').insert(insertPayload)
        error = retry.error || null
      }

      if (error) throw error

      if (missingColumnsDropped) {
        notify('Listing added. Some fields were skipped because matching DB columns are missing.', 'info')
      }

      notify('Listing added successfully!', 'success')
      navigate('/farmer/listings')
    } catch (err) {
      console.error('Error adding listing:', err)
      notify(err.message || 'Failed to add listing. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '20px' }}>
      <h2>Add New Listing</h2>

      <form onSubmit={handleSubmit} noValidate>
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
            Crop *
          </label>
          <input
            type="text"
            value={form.crop}
            onChange={e => updateForm('crop', e.target.value)}
            style={INPUT_STYLE}
            required
            list="crop-suggestions"
            placeholder="Type crop name (e.g. Wheat, Avocado, Dragon Fruit)"
          />
          <datalist id="crop-suggestions">
            {CROP_SUGGESTIONS.map(crop => (
              <option key={crop} value={crop} />
            ))}
          </datalist>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Quantity (kg) *
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={form.quantity_kg}
              onChange={e => updateForm('quantity_kg', e.target.value)}
              style={INPUT_STYLE}
              required
              placeholder="e.g. 5000"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Price per kg (INR) *
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={form.price_per_kg}
              onChange={e => updateForm('price_per_kg', e.target.value)}
              style={INPUT_STYLE}
              required
              placeholder="e.g. 28.50"
            />
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
            Location
          </label>
          <input
            type="text"
            value={form.location}
            onChange={e => updateForm('location', e.target.value)}
            style={INPUT_STYLE}
            placeholder="e.g. Hoshangabad, Madhya Pradesh"
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
            Quality
          </label>
          <select
            value={form.quality}
            onChange={e => updateForm('quality', e.target.value)}
            style={INPUT_STYLE}
          >
            {QUALITY_GRADES.map(grade => (
              <option key={grade} value={grade}>{grade}</option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
            Description
          </label>
          <textarea
            value={form.description}
            onChange={e => updateForm('description', e.target.value)}
            rows={4}
            style={{ ...INPUT_STYLE, resize: 'vertical' }}
            placeholder="e.g. Freshly harvested wheat grains with low moisture content..."
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
            Primary Image URL (optional)
          </label>
          <input
            type="url"
            value={form.image_url}
            onChange={e => updateForm('image_url', e.target.value)}
            style={INPUT_STYLE}
            placeholder="https://example.com/images/wheat.jpg"
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
            Additional Photo URLs (optional)
          </label>
          <textarea
            value={form.image_urls_text}
            onChange={e => updateForm('image_urls_text', e.target.value)}
            rows={3}
            style={{ ...INPUT_STYLE, resize: 'vertical' }}
            placeholder="One URL per line or comma-separated"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Chemicals
            </label>
            <textarea
              value={form.chemicals}
              onChange={e => updateForm('chemicals', e.target.value)}
              rows={3}
              style={{ ...INPUT_STYLE, resize: 'vertical' }}
              placeholder="e.g. None, Neem extract"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Pesticides
            </label>
            <textarea
              value={form.pesticides}
              onChange={e => updateForm('pesticides', e.target.value)}
              rows={3}
              style={{ ...INPUT_STYLE, resize: 'vertical' }}
              placeholder="e.g. Trichoderma, Bio spray"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: 6, fontWeight: 500 }}>
              Fertilizers
            </label>
            <textarea
              value={form.fertilizers}
              onChange={e => updateForm('fertilizers', e.target.value)}
              rows={3}
              style={{ ...INPUT_STYLE, resize: 'vertical' }}
              placeholder="e.g. Vermicompost, NPK 19:19:19"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '14px',
            background: loading ? '#9ca3af' : '#1a4d2e',
            color: '#ffffff',
            border: 'none',
            borderRadius: 10,
            fontSize: 16,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'background 0.2s',
          }}
        >
          {loading ? 'Adding Listing...' : 'Add Listing'}
        </button>
      </form>

      <div style={{ marginTop: 48 }}>
        <AIPricePredictor
          cropName={form.crop}
          quantity={form.quantity_kg}
          location={form.location}
          onUsePrice={(p) => updateForm('price_per_kg', String(p ?? ''))}
        />
        <AIQualityGrader cropName={form.crop} />
      </div>
    </div>
  )
}
