// Agritrust 360/src/pages/farmer/EditListing.jsx
import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useListings } from '../../hooks/useListings.js'
import { useNotification } from '../../hooks/useNotification.js'
import { QUALITY_GRADES, UNITS } from '../../lib/constants.js'
import Button from '../../components/ui/Button.jsx'

export default function EditListing() {
  const { id } = useParams()
  const { listings, updateListing } = useListings()
  const { notify } = useNotification()
  const navigate = useNavigate()

  const listing = listings.find(l => l.id === parseInt(id))
  const [form, setForm] = useState(null)

  useEffect(() => {
    if (listing) {
      setForm({
        crop:         listing.crop,
        quantity:     listing.quantity,
        unit:         listing.unit || 'kg',
        pricePerUnit: listing.pricePerUnit || listing.pricePerKg || '',
        quality:      listing.quality,
        location:     listing.location,
        harvest:      listing.harvest || '',
        description:  listing.description || '',
        chemicals:    (listing.chemicals || []).join(', '),
        pesticides:   (listing.pesticides || []).join(', '),
        fertilizers:  (listing.fertilizers || []).join(', '),
        certifications: (listing.certifications || []).join(', '),
        image:        listing.image || '',
        farmImage:    listing.farmImage || '',
      })
    }
  }, [listing])

  if (!listing || !form) return <div style={{ padding:40, color:'var(--muted)' }}>Listing not found.</div>

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSave = () => {
    updateListing(listing.id, {
      ...listing,
      crop:        form.crop,
      quantity:    form.quantity,
      unit:        form.unit,
      pricePerUnit:parseInt(form.pricePerUnit),
      quality:     form.quality,
      location:    form.location,
      harvest:     form.harvest,
      description: form.description,
      chemicals:   form.chemicals.split(',').map(s=>s.trim()).filter(Boolean),
      pesticides:  form.pesticides.split(',').map(s=>s.trim()).filter(Boolean),
      fertilizers: form.fertilizers.split(',').map(s=>s.trim()).filter(Boolean),
      certifications: form.certifications.split(',').map(s=>s.trim()).filter(Boolean),
      image:       form.image,
      farmImage:   form.farmImage,
    })
    notify('Listing updated successfully.', 'success')
    navigate('/farmer/listings')
  }

  return (
    <div className="anim-fadeIn form-page">
      <div className="section-header">
        <div>
          <div className="section-title">Edit Listing</div>
          <div className="section-sub">{listing.crop}</div>
        </div>
      </div>

      <div className="card card-p">
        <div className="form-grid">
          {[
            { label:'Crop Name',      key:'crop',        placeholder:'Organic Tomatoes' },
            { label:'Location',       key:'location',    placeholder:'Nashik, Maharashtra' },
            { label:'Description',    key:'description', as:'textarea', placeholder:'Describe your produce…' },
          ].map(f => (
            <div key={f.key} className="field" style={f.as === 'textarea' ? { gridColumn:'1/-1' } : {}}>
              <label className="label">{f.label}</label>
              {f.as === 'textarea'
                ? <textarea className="input" rows={3} value={form[f.key]} onChange={e => set(f.key, e.target.value)} placeholder={f.placeholder} />
                : <input className="input" value={form[f.key]} onChange={e => set(f.key, e.target.value)} placeholder={f.placeholder} />
              }
            </div>
          ))}

          <div className="field">
            <label className="label">Quantity</label>
            <div style={{ display:'flex', gap:8 }}>
              <input className="input" type="number" value={form.quantity} onChange={e => set('quantity', e.target.value)} />
              <select className="input" style={{ width:90 }} value={form.unit} onChange={e => set('unit', e.target.value)}>
                {UNITS.map(u => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>

          <div className="field">
            <label className="label">Min Price (₹/{form.unit})</label>
            <input className="input" type="number" value={form.pricePerUnit} onChange={e => set('pricePerUnit', e.target.value)} />
          </div>

          <div className="field">
            <label className="label">Quality Grade</label>
            <select className="input" value={form.quality} onChange={e => set('quality', e.target.value)}>
              {QUALITY_GRADES.map(g => <option key={g}>{g}</option>)}
            </select>
          </div>

          <div className="field">
            <label className="label">Harvest Date</label>
            <input className="input" type="date" value={form.harvest} onChange={e => set('harvest', e.target.value)} />
          </div>
        </div>

        <div style={{ borderTop:'1px solid var(--border)', paddingTop:20, marginTop:20 }}>
          <h4 style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, marginBottom:16 }}>Agricultural Details</h4>
          <div className="form-grid">
            {[
              ['Chemicals',      'chemicals',     'None, or list names'],
              ['Pesticides',     'pesticides',    'Neem Oil, …'],
              ['Fertilizers',    'fertilizers',   'Urea, DAP, …'],
              ['Certifications', 'certifications','Organic India, GI Tag, …'],
            ].map(([l, k, ph]) => (
              <div key={k} className="field">
                <label className="label">{l}</label>
                <input className="input" value={form[k]} onChange={e => set(k, e.target.value)} placeholder={ph} />
              </div>
            ))}
            {[
              ['Crop Photo URL',  'image'],
              ['Farm Photo URL',  'farmImage'],
            ].map(([l, k]) => (
              <div key={k} className="field">
                <label className="label">{l}</label>
                <input className="input" value={form[k]} onChange={e => set(k, e.target.value)} placeholder="https://…" />
              </div>
            ))}
          </div>
        </div>

        <div style={{ display:'flex', gap:10, marginTop:24 }}>
          <Button variant="outline" onClick={() => navigate('/farmer/listings')}>Cancel</Button>
          <Button variant="primary" onClick={handleSave}>Save Changes</Button>
        </div>
      </div>
    </div>
  )
}