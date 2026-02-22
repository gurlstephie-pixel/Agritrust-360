// agriconnect/src/pages/farmer/AddListing.jsx
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { useListings } from '../../hooks/useListings.js'
import { useNotification } from '../../hooks/useNotification.js'
import { QUALITY_GRADES, UNITS, SOIL_TYPES, WATER_SOURCES } from '../../lib/constants.js'
import { splitComma } from '../../lib/utils.js'
import { uploadMultipleImages } from '../../hooks/useCropAnalysis.js'
import { supabase } from '../../lib/supabase.js'
import Button from '../../components/ui/Button.jsx'
import CropQualityAnalyzer from '../../components/listings/CropQualityAnalyzer.jsx'

const STEPS = [
  { n:1, label:'Basic Info',    icon:'📋' },
  { n:2, label:'Crop Details',  icon:'🌱' },
  { n:3, label:'Photos & Docs', icon:'📸' },
]

const INIT = {
  crop:'', quantity:'', unit:'kg', pricePerUnit:'', quality:'Grade A',
  location:'', harvest:'', description:'',
  chemicals:'', pesticides:'', fertilizers:'',
  water:'', soilType:'', certifications:'',
  cropImages:[],    // Supabase URLs after upload
  farmImages:[],    // Supabase URLs after upload
  cropPreviews:[],  // local blob URLs for display
  farmPreviews:[],  // local blob URLs for display
  cropFiles:[],     // ✅ raw File objects — used for AI analysis (no CORS)
  farmFiles:[],     // raw File objects
}

export default function AddListing() {
  const { user }              = useAuth()
  const { addListing }        = useListings()
  const { notify }            = useNotification()
  const navigate              = useNavigate()

  const [step, setStep]           = useState(1)
  const [form, setForm]           = useState(INIT)
  const [errors, setErrors]       = useState({})
  const [uploading, setUploading] = useState({ crop:false, farm:false })
  const [saving, setSaving]       = useState(false)

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  // ── Multi-image upload ────────────────────────────────────────────────────
  const handleMultiUpload = async (files, type) => {
    if (!files || files.length === 0) return

    const fileArray = Array.from(files)

    // ✅ Store raw File objects for AI analysis
    // ✅ Show local previews immediately
    const previews = fileArray.map(f => URL.createObjectURL(f))

    setForm(p => type === 'crop'
      ? { ...p, cropPreviews:[...p.cropPreviews, ...previews], cropFiles:[...p.cropFiles, ...fileArray] }
      : { ...p, farmPreviews:[...p.farmPreviews, ...previews], farmFiles:[...p.farmFiles, ...fileArray] }
    )

    // Upload to Supabase in background
    setUploading(p => ({ ...p, [type]: true }))
    const bucket = type === 'crop' ? 'crops' : 'farms'
    const { urls, errors: uploadErrors } = await uploadMultipleImages(fileArray, bucket)
    setUploading(p => ({ ...p, [type]: false }))

    if (uploadErrors.length > 0) notify(`${uploadErrors.length} image(s) failed to upload`, 'error')

    if (urls.length > 0) {
      setForm(p => type === 'crop'
        ? { ...p, cropImages:[...p.cropImages, ...urls] }
        : { ...p, farmImages:[...p.farmImages, ...urls] }
      )
      notify(`${urls.length} image(s) uploaded!`, 'success')
    }
  }

  const removeImage = (type, index) => {
    setForm(p => type === 'crop'
      ? {
          ...p,
          cropImages:   p.cropImages.filter((_,i)   => i !== index),
          cropPreviews: p.cropPreviews.filter((_,i)  => i !== index),
          cropFiles:    p.cropFiles.filter((_,i)     => i !== index),
        }
      : {
          ...p,
          farmImages:   p.farmImages.filter((_,i)   => i !== index),
          farmPreviews: p.farmPreviews.filter((_,i)  => i !== index),
          farmFiles:    p.farmFiles.filter((_,i)     => i !== index),
        }
    )
  }

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (!form.crop)         e.crop         = 'Required'
    if (!form.quantity)     e.quantity     = 'Required'
    if (!form.pricePerUnit) e.pricePerUnit = 'Required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!validate()) { notify('Please fill in required fields.', 'error'); return }
    setSaving(true)

    const FALLBACK_CROP = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=600&q=80'
    const FALLBACK_FARM = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=600&q=80'

    const payload = {
      farmer_id:      user.id,
      farmer_name:    user.name,
      crop:           form.crop,
      quantity:       form.quantity,
      unit:           form.unit,
      price_per_unit: parseFloat(form.pricePerUnit),
      quality_grade:  form.quality,
      location:       form.location || 'India',
      harvest_date:   form.harvest  || null,
      chemicals:      splitComma(form.chemicals)      || [],
      pesticides:     splitComma(form.pesticides)     || [],
      fertilizers:    splitComma(form.fertilizers)    || [],
      water_source:   form.water,
      soil_type:      form.soilType,
      certifications: splitComma(form.certifications) || [],
      description:    form.description,
      status:         'active',
      min_bid:        parseFloat(form.pricePerUnit),
      current_bid:    0,
      bid_count:      0,
      image_url:      form.cropImages[0] || FALLBACK_CROP,
      farm_image_url: form.farmImages[0] || FALLBACK_FARM,
      images:         form.cropImages.length > 0 ? form.cropImages : [FALLBACK_CROP],
      farm_images:    form.farmImages.length > 0 ? form.farmImages : [FALLBACK_FARM],
    }

    if (supabase) {
      const { data: saved, error: dbError } = await supabase
        .from('listings')
        .insert(payload)
        .select()
        .single()

      if (dbError) {
        console.error('[AddListing] DB error:', dbError)
        notify('Failed to save: ' + dbError.message, 'error')
        setSaving(false)
        return
      }

      addListing({
        id:             saved.id,
        farmerId:       saved.farmer_id,
        farmerName:     saved.farmer_name,
        crop:           saved.crop,
        quantity:       saved.quantity,
        unit:           saved.unit,
        pricePerUnit:   saved.price_per_unit,
        quality:        saved.quality_grade,
        location:       saved.location,
        harvest:        saved.harvest_date,
        chemicals:      saved.chemicals,
        pesticides:     saved.pesticides,
        fertilizers:    saved.fertilizers,
        water:          saved.water_source,
        soilType:       saved.soil_type,
        certifications: saved.certifications,
        description:    saved.description,
        status:         saved.status,
        minBid:         saved.min_bid,
        currentBid:     saved.current_bid,
        bidCount:       saved.bid_count,
        image:          saved.image_url,
        farmImage:      saved.farm_image_url,
        images:         saved.images,
        farmImages:     saved.farm_images,
        createdAt:      saved.created_at,
      })
    } else {
      // Mock mode
      addListing({
        id:           Date.now(),
        farmerId:     user.id,
        farmerName:   user.name,
        crop:         form.crop,
        quantity:     form.quantity,
        unit:         form.unit,
        pricePerUnit: parseFloat(form.pricePerUnit),
        quality:      form.quality,
        location:     form.location || 'India',
        status:       'active',
        minBid:       parseFloat(form.pricePerUnit),
        currentBid:   0, bidCount: 0,
        image:        form.cropImages[0]  || FALLBACK_CROP,
        farmImage:    form.farmImages[0]  || FALLBACK_FARM,
        images:       form.cropImages,
        farmImages:   form.farmImages,
        createdAt:    new Date().toISOString().split('T')[0],
      })
    }

    setSaving(false)
    notify('Listing published! Traders can now view and bid.', 'success')
    navigate('/farmer/listings')
  }

  // ── Styles ────────────────────────────────────────────────────────────────
  const inputStyle = (key) => ({
    width:'100%', padding:'10px 14px', borderRadius:10, fontSize:14, boxSizing:'border-box',
    border:`1.5px solid ${errors[key] ? 'var(--accent)' : 'var(--border)'}`,
    background:'var(--light)', outline:'none',
  })
  const labelStyle = { fontSize:13, fontWeight:600, color:'var(--dark)', marginBottom:6, display:'block' }
  const fieldStyle = { display:'flex', flexDirection:'column', marginBottom:20 }
  const errorStyle = { fontSize:12, color:'var(--accent)', marginTop:4 }
  const grid2      = { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 20px' }
  const fullCol    = { gridColumn:'1 / -1' }

  const ImageGrid = ({ previews, urls, type }) => (
    <div style={{ display:'flex', flexWrap:'wrap', gap:10, marginTop:10 }}>
      {previews.map((src, i) => (
        <div key={i} style={{ position:'relative', width:100, height:80 }}>
          <img src={src} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:10, border:'1.5px solid var(--border)' }} />
          {urls[i] && (
            <div style={{ position:'absolute', top:4, right:4, background:'var(--primary)', borderRadius:'50%', width:18, height:18, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#fff' }}>✓</div>
          )}
          <button onClick={() => removeImage(type, i)} style={{
            position:'absolute', top:4, left:4, background:'rgba(0,0,0,0.55)',
            border:'none', borderRadius:'50%', width:18, height:18,
            color:'#fff', fontSize:11, cursor:'pointer',
            display:'flex', alignItems:'center', justifyContent:'center',
          }}>✕</button>
        </div>
      ))}
    </div>
  )

  return (
    <div className="anim-fadeIn" style={{ maxWidth:720, margin:'0 auto' }}>

      {/* Step Indicator */}
      <div style={{ display:'flex', gap:8, marginBottom:28 }}>
        {STEPS.map(s => (
          <div key={s.n} onClick={() => s.n < step && setStep(s.n)} style={{
            flex:1, padding:'10px 0', borderRadius:12, textAlign:'center',
            fontSize:13, fontWeight:700, cursor: s.n < step ? 'pointer' : 'default',
            background: step === s.n ? 'var(--primary)' : step > s.n ? 'var(--primary-light)' : 'var(--light)',
            color: step === s.n ? '#fff' : step > s.n ? 'var(--primary)' : 'var(--muted)',
            border:'1.5px solid', borderColor: step >= s.n ? 'var(--primary)' : 'var(--border)',
            transition:'all 0.2s',
          }}>
            {s.icon} {s.label}
          </div>
        ))}
      </div>

      <div className="card card-p">

        {/* ══ STEP 1: Basic Info ══ */}
        {step === 1 && (
          <div>
            <h3 style={{ marginBottom:24, fontFamily:"'Syne',sans-serif" }}>📋 Basic Information</h3>
            <div style={grid2}>
              <div style={{ ...fieldStyle, ...fullCol }}>
                <label style={labelStyle}>Crop Name *</label>
                <input style={inputStyle('crop')} placeholder="e.g. Organic Tomatoes"
                  value={form.crop} onChange={e => set('crop', e.target.value)} />
                {errors.crop && <span style={errorStyle}>{errors.crop}</span>}
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Quantity *</label>
                <input style={inputStyle('quantity')} placeholder="e.g. 500" type="number"
                  value={form.quantity} onChange={e => set('quantity', e.target.value)} />
                {errors.quantity && <span style={errorStyle}>{errors.quantity}</span>}
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Unit</label>
                <select style={inputStyle('unit')} value={form.unit} onChange={e => set('unit', e.target.value)}>
                  {UNITS.map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Price per Unit (₹) *</label>
                <input style={inputStyle('pricePerUnit')} placeholder="e.g. 45" type="number"
                  value={form.pricePerUnit} onChange={e => set('pricePerUnit', e.target.value)} />
                {errors.pricePerUnit && <span style={errorStyle}>{errors.pricePerUnit}</span>}
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Quality Grade</label>
                <select style={inputStyle('quality')} value={form.quality} onChange={e => set('quality', e.target.value)}>
                  {QUALITY_GRADES.map(q => <option key={q}>{q}</option>)}
                </select>
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Location</label>
                <input style={inputStyle('location')} placeholder="e.g. Nashik, Maharashtra"
                  value={form.location} onChange={e => set('location', e.target.value)} />
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Harvest Date</label>
                <input style={inputStyle('harvest')} type="date"
                  value={form.harvest} onChange={e => set('harvest', e.target.value)} />
              </div>
              <div style={{ ...fieldStyle, ...fullCol }}>
                <label style={labelStyle}>Description</label>
                <textarea style={{ ...inputStyle('description'), resize:'vertical', minHeight:90 }}
                  placeholder="Describe your produce, farming methods, etc."
                  value={form.description} onChange={e => set('description', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* ══ STEP 2: Crop Details ══ */}
        {step === 2 && (
          <div>
            <h3 style={{ marginBottom:24, fontFamily:"'Syne',sans-serif" }}>🌱 Crop & Farm Details</h3>
            <div style={grid2}>
              <div style={fieldStyle}>
                <label style={labelStyle}>Soil Type</label>
                <select style={inputStyle('soilType')} value={form.soilType} onChange={e => set('soilType', e.target.value)}>
                  <option value="">Select soil type</option>
                  {SOIL_TYPES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div style={fieldStyle}>
                <label style={labelStyle}>Water Source</label>
                <select style={inputStyle('water')} value={form.water} onChange={e => set('water', e.target.value)}>
                  <option value="">Select water source</option>
                  {WATER_SOURCES.map(w => <option key={w}>{w}</option>)}
                </select>
              </div>
              <div style={{ ...fieldStyle, ...fullCol }}>
                <label style={labelStyle}>Chemicals Used <span style={{ fontWeight:400, color:'var(--muted)' }}>(comma-separated)</span></label>
                <input style={inputStyle('chemicals')} placeholder="e.g. None, or list chemicals"
                  value={form.chemicals} onChange={e => set('chemicals', e.target.value)} />
              </div>
              <div style={{ ...fieldStyle, ...fullCol }}>
                <label style={labelStyle}>Pesticides Used</label>
                <input style={inputStyle('pesticides')} placeholder="e.g. Neem Oil, Trichoderma"
                  value={form.pesticides} onChange={e => set('pesticides', e.target.value)} />
              </div>
              <div style={{ ...fieldStyle, ...fullCol }}>
                <label style={labelStyle}>Fertilizers Used</label>
                <input style={inputStyle('fertilizers')} placeholder="e.g. Vermicompost, DAP"
                  value={form.fertilizers} onChange={e => set('fertilizers', e.target.value)} />
              </div>
              <div style={{ ...fieldStyle, ...fullCol }}>
                <label style={labelStyle}>Certifications</label>
                <input style={inputStyle('certifications')} placeholder="e.g. Organic India, APEDA"
                  value={form.certifications} onChange={e => set('certifications', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* ══ STEP 3: Photos ══ */}
        {step === 3 && (
          <div>
            <h3 style={{ marginBottom:24, fontFamily:"'Syne',sans-serif" }}>📸 Photos & Media</h3>

            {/* Crop Photos */}
            <div style={{ ...fieldStyle, marginBottom:28 }}>
              <label style={labelStyle}>
                🖼️ Crop Photos
                <span style={{ fontWeight:400, color:'var(--muted)', marginLeft:8, fontSize:12 }}>
                  Select multiple — first image is the main photo
                </span>
              </label>
              <input type="file" accept="image/*" multiple
                style={{ ...inputStyle('cropImages'), padding:8 }}
                onChange={e => handleMultiUpload(e.target.files, 'crop')}
              />
              {uploading.crop && (
                <div style={{ fontSize:13, color:'var(--muted)', marginTop:6 }}>⏳ Uploading to Supabase...</div>
              )}
              <ImageGrid previews={form.cropPreviews} urls={form.cropImages} type="crop" />

              {/* ✅ Pass File object directly — no CORS, no fetch needed */}
              {form.cropFiles.length > 0 && (
                <CropQualityAnalyzer
                  imageFile={form.cropFiles[0]}
                  imageUrl={form.cropImages[0]}
                  cropName={form.crop}
                  onGradeDetected={grade => set('quality', grade)}
                />
              )}
            </div>

            {/* Farm Photos */}
            <div style={fieldStyle}>
              <label style={labelStyle}>
                🌾 Farm Photos
                <span style={{ fontWeight:400, color:'var(--muted)', marginLeft:8, fontSize:12 }}>
                  Select multiple
                </span>
              </label>
              <input type="file" accept="image/*" multiple
                style={{ ...inputStyle('farmImages'), padding:8 }}
                onChange={e => handleMultiUpload(e.target.files, 'farm')}
              />
              {uploading.farm && (
                <div style={{ fontSize:13, color:'var(--muted)', marginTop:6 }}>⏳ Uploading to Supabase...</div>
              )}
              <ImageGrid previews={form.farmPreviews} urls={form.farmImages} type="farm" />
            </div>

            {/* Summary */}
            <div style={{ padding:16, background:'var(--light)', borderRadius:12, border:'1px solid var(--border)', marginTop:16 }}>
              <div style={{ fontWeight:700, marginBottom:10 }}>📋 Listing Summary</div>
              <div style={{ fontSize:13, color:'var(--muted)', lineHeight:1.9 }}>
                <strong>Crop:</strong> {form.crop || '—'} &nbsp;|&nbsp;
                <strong>Qty:</strong> {form.quantity} {form.unit} &nbsp;|&nbsp;
                <strong>Price:</strong> ₹{form.pricePerUnit}/{form.unit}<br />
                <strong>Location:</strong> {form.location || '—'} &nbsp;|&nbsp;
                <strong>Quality:</strong> {form.quality}<br />
                <strong>Crop Images:</strong> {form.cropImages.length} uploaded &nbsp;|&nbsp;
                <strong>Farm Images:</strong> {form.farmImages.length} uploaded
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:32 }}>
          <Button variant="outline" onClick={() => setStep(s => Math.max(1,s-1))} disabled={step===1}>
            ← Previous
          </Button>
          {step < 3
            ? <Button variant="primary" onClick={() => setStep(s => s+1)}>Next Step →</Button>
            : <Button variant="secondary" onClick={handleSubmit} disabled={saving || uploading.crop || uploading.farm}>
                {saving ? '⏳ Publishing...' : uploading.crop || uploading.farm ? '⏳ Waiting for uploads...' : '✓ Publish Listing'}
              </Button>
          }
        </div>

      </div>
    </div>
  )
}