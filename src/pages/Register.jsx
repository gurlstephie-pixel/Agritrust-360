// Agritrust 360/src/pages/Register.jsx
import { useState } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { useNotification } from '../hooks/useNotification.js'

const ROLES = [
  { id:'farmer',   icon:'🌾', label:'Farmer',   description:'List & sell your produce directly to traders', color:'#2d7a4f', bg:'rgba(45,122,79,0.08)'   },
  { id:'trader',   icon:'🏪', label:'Trader',   description:'Browse & bid on fresh crops from farmers',    color:'#d97706', bg:'rgba(217,119,6,0.08)'   },
  { id:'logistics', icon:'🚚', label:'logistics', description:'Facilitate pickups & earn commission',         color:'#2563eb', bg:'rgba(37,99,235,0.08)'   },
]

const FARMER_FIELDS = [
  { key:'farmName',    label:'Farm Name',           placeholder:'e.g. Green Valley Farm',        required:true,  span:2 },
  { key:'farmSize',    label:'Farm Size (acres)',    placeholder:'e.g. 5',   type:'number',       required:true,  span:1 },
  { key:'experience',  label:'Years of Farming',     placeholder:'e.g. 10', type:'number',       required:false, span:1 },
  { key:'cropTypes',   label:'Crops You Grow',       placeholder:'e.g. Tomatoes, Rice, Mangoes', required:true,  span:2 },
  { key:'village',     label:'Village / Taluka',     placeholder:'e.g. Devgad',                  required:true,  span:1 },
  { key:'district',    label:'District',             placeholder:'e.g. Sindhudurg',              required:true,  span:1 },
  { key:'state',       label:'State',                placeholder:'e.g. Maharashtra',             required:true,  span:1 },
  { key:'soilType',    label:'Soil Type',            placeholder:'e.g. Red Laterite',            required:false, span:1 },
  { key:'bankAccount', label:'Bank Account Number',  placeholder:'For receiving payments',       required:false, span:1 },
  { key:'ifsc',        label:'IFSC Code',            placeholder:'e.g. SBIN0001234',             required:false, span:1 },
]
const TRADER_FIELDS = [
  { key:'businessName',   label:'Business Name',      placeholder:'e.g. Mehta Agro Traders',   required:true,  span:2 },
  { key:'tradeType',      label:'Trade Type',          placeholder:'e.g. Wholesale, Retail',   required:true,  span:1 },
  { key:'gstNumber',      label:'GST Number',          placeholder:'e.g. 27AAPFU0939F1ZV',    required:false, span:1 },
  { key:'preferredCrops', label:'Preferred Crops',     placeholder:'e.g. Rice, Wheat, Pulses', required:false, span:2 },
  { key:'city',           label:'City',                placeholder:'e.g. Mumbai',              required:true,  span:1 },
  { key:'state',          label:'State',               placeholder:'e.g. Maharashtra',         required:true,  span:1 },
  { key:'experience',     label:'Years in Trade',      placeholder:'e.g. 5', type:'number',    required:false, span:1 },
  { key:'bankAccount',    label:'Bank Account Number', placeholder:'For escrow payments',      required:false, span:1 },
  { key:'ifsc',           label:'IFSC Code',           placeholder:'e.g. HDFC0001234',         required:false, span:2 },
]
const logistics_FIELDS = [
  { key:'vehicleType',   label:'Vehicle Type',           placeholder:'e.g. Tempo, Mini Truck',  required:true,  span:1 },
  { key:'vehicleNumber', label:'Vehicle Number',         placeholder:'e.g. MH-04-AB-1234',      required:true,  span:1 },
  { key:'capacity',      label:'Carrying Capacity (kg)', placeholder:'e.g. 2000', type:'number', required:true,  span:1 },
  { key:'licenseNumber', label:'Driving License No.',    placeholder:'e.g. MH0420120012345',    required:true,  span:1 },
  { key:'city',          label:'Base City',              placeholder:'e.g. Nashik',             required:true,  span:1 },
  { key:'state',         label:'State',                  placeholder:'e.g. Maharashtra',        required:true,  span:1 },
  { key:'serviceRadius', label:'Service Radius (km)',    placeholder:'e.g. 100', type:'number', required:false, span:1 },
  { key:'experience',    label:'Years of Experience',    placeholder:'e.g. 3',   type:'number', required:false, span:1 },
  { key:'bankAccount',   label:'Bank Account Number',    placeholder:'For commission payments', required:false, span:1 },
  { key:'ifsc',          label:'IFSC Code',              placeholder:'e.g. ICIC0001234',        required:false, span:1 },
]
const ROLE_FIELDS = { farmer:FARMER_FIELDS, trader:TRADER_FIELDS, logistics:logistics_FIELDS }
const STEPS = ['Choose Role','Account Info','Profile Details','Review & Submit']
const toArr = (str) => str ? str.split(',').map(s=>s.trim()).filter(Boolean) : []
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

function isMissingColumnError(error) {
  const msg = String(error?.message || '').toLowerCase()
  return error?.code === '42703' || error?.code === 'PGRST204' || msg.includes('does not exist') || msg.includes('schema cache')
}

function getMissingColumnName(error) {
  const text = String(error?.message || '')
  // Postgres: column "service_radius_km" of relation "logistics_profiles" does not exist
  const pgMatch = text.match(/column\s+["']?([a-zA-Z0-9_]+)["']?\s+does not exist/i)
  if (pgMatch?.[1]) return pgMatch[1]
  // PostgREST cache errors can vary; we best-effort parse any "'col'" mention
  const cacheMatch = text.match(/'([a-zA-Z0-9_]+)'\s+column/i)
  return cacheMatch?.[1] || null
}

async function upsertWithMissingColumnFallback(table, payload, onConflict = 'id') {
  let insertPayload = { ...payload }
  let attempts = 0
  let lastError = null

  while (attempts < 10) {
    const { error } = await supabase
      .from(table)
      .upsert(insertPayload, { onConflict })

    if (!error) return { error: null }

    lastError = error
    if (!isMissingColumnError(error)) break

    const missing = getMissingColumnName(error)
    if (!missing || !(missing in insertPayload)) break

    delete insertPayload[missing]
    attempts += 1
  }

  return { error: lastError }
}

// shared input style
const inp = (hasErr) => ({
  width:'100%', padding:'11px 14px', borderRadius:10, fontSize:14,
  boxSizing:'border-box', outline:'none', color:'#111',
  border:`1.5px solid ${hasErr ? '#ef4444' : '#d1ddd1'}`,
  background:'#fff', transition:'border-color 0.2s',
})
const lbl = { fontSize:13, fontWeight:600, color:'#1a2e1a', marginBottom:5, display:'block' }
const fld = { display:'flex', flexDirection:'column', marginBottom:16 }
const ers = { fontSize:12, color:'#ef4444', marginTop:3 }
const g2  = { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 16px' }

export default function Register() {
  const [searchParams]        = useSearchParams()
  const { notify }            = useNotification()
  const navigate              = useNavigate()
  const preRole               = searchParams.get('role')

  const [step,    setStep]    = useState(preRole ? 1 : 0)
  const [role,    setRole]    = useState(preRole || null)
  const [loading, setLoading] = useState(false)
  const [errors,  setErrors]  = useState({})
  const [account, setAccount] = useState({ name:'', email:'', phone:'', password:'', confirm:'' })
  const [profile, setProfile] = useState({})

  const setAcc = (k,v) => { setAccount(p=>({...p,[k]:v})); setErrors(p=>({...p,[k]:''})) }
  const setPro = (k,v) => { setProfile(p=>({...p,[k]:v})); setErrors(p=>({...p,[k]:''})) }

  const validate = () => {
    const e = {}
    if (step===0 && !role)                               e.role     = 'Please select a role'
    if (step===1) {
      if (!account.name.trim())                          e.name     = 'Required'
      if (!/\S+@\S+\.\S+/.test(account.email))          e.email    = 'Valid email required'
      if (!/^\d{10}$/.test(account.phone))              e.phone    = '10-digit number required'
      if (!account.password || account.password.length<6)e.password= 'Min 6 characters'
      if (account.password !== account.confirm)          e.confirm  = 'Passwords do not match'
    }
    if (step===2) {
      ROLE_FIELDS[role]?.forEach(f => {
        if (f.required && !profile[f.key]?.toString().trim()) e[f.key] = 'Required'
      })
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => { if (validate()) setStep(s=>s+1) }
  const back = () => { setStep(s=>s-1); setErrors({}) }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      // ── 1. Create auth user ──────────────────────────────────────────
      const location = profile.village
        ? [profile.village, profile.district, profile.state].filter(Boolean).join(', ')
        : [profile.city, profile.state].filter(Boolean).join(', ')

      const roleMetadata = (() => {
        if (role === 'farmer') {
          return {
            farm_name:    profile.farmName?.trim()     || null,
            farm_size:    profile.farmSize ? Number(profile.farmSize) : null,
            crop_types:   toArr(profile.cropTypes),
            village:      profile.village?.trim()      || null,
            district:     profile.district?.trim()     || null,
            state:        profile.state?.trim()        || null,
            soil_type:    profile.soilType?.trim()     || null,
            experience:   profile.experience ? Number(profile.experience) : null,
            bank_account: profile.bankAccount?.trim()  || null,
            ifsc_code:    profile.ifsc?.trim()         || null,
          }
        }
        if (role === 'trader') {
          return {
            business_name:   profile.businessName?.trim()  || null,
            gst_number:      profile.gstNumber?.trim()     || null,
            trade_type:      profile.tradeType?.trim()     || null,
            city:            profile.city?.trim()          || null,
            state:           profile.state?.trim()         || null,
            experience:      profile.experience ? Number(profile.experience) : null,
            preferred_crops: toArr(profile.preferredCrops),
            bank_account:    profile.bankAccount?.trim()   || null,
            ifsc_code:       profile.ifsc?.trim()          || null,
          }
        }
        if (role === 'logistics') {
          return {
            vehicle_type:   profile.vehicleType?.trim()   || null,
            vehicle_number: profile.vehicleNumber?.trim() || null,
            capacity_kg:    profile.capacity ? Number(profile.capacity) : null,
            license_number: profile.licenseNumber?.trim() || null,
            city:           profile.city?.trim()          || null,
            state:          profile.state?.trim()         || null,
            service_radius: profile.serviceRadius ? Number(profile.serviceRadius) : null,
            experience:     profile.experience ? Number(profile.experience) : null,
            bank_account:   profile.bankAccount?.trim()   || null,
            ifsc_code:      profile.ifsc?.trim()          || null,
          }
        }
        return {}
      })()

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email:    account.email.trim().toLowerCase(),
        password: account.password,
        options:  {
          data: {
            name:     account.name.trim(),
            role,
            phone:    account.phone.trim(),
            location: location || null,
            ...roleMetadata,
          },
        },
      })

      if (signUpError) {
        // "User already registered" — guide them to login
        if (signUpError.message.toLowerCase().includes('already')) {
          notify('This email is already registered. Please sign in instead.', 'error')
        } else {
          notify(signUpError.message, 'error')
        }
        setLoading(false)
        return
      }

      const userId = authData?.user?.id
      if (!userId) {
        notify('Signup failed — no user returned. Try again.', 'error')
        setLoading(false)
        return
      }

      // ── 2. Wait for DB trigger to create the profile row ────────────
      // The SECURITY DEFINER trigger fires after INSERT on auth.users.
      // We wait 1.5s to ensure it completes before we upsert extra fields.
      await sleep(1500)

      // ── 3. Upsert profile with extra fields (phone, location) ────────
      // onConflict:'id' means: if trigger already created row, just update it
      // If email confirmation is ON, signUp can return no session; then RLS will block these upserts.
      // In that case, rely on DB triggers + user_metadata, and let the user sign in after verification.
      const hasSession = !!authData?.session?.access_token
      if (!hasSession) {
        notify('🎉 Account created! Please check your email to verify, then sign in.', 'success')
        navigate('/login')
        return
      }

      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id:       userId,
          name:     account.name.trim(),
          email:    account.email.trim().toLowerCase(),
          phone:    account.phone.trim(),
          role,
          location: location || null,
        }, { onConflict: 'id' })

      // Profile upsert failure is non-fatal — trigger already created the row
      if (profileError) {
        console.warn('[Register] Profile upsert (non-fatal):', profileError.message)
      }

      // ── 4. Insert role-specific profile ─────────────────────────────
      if (role === 'farmer') {
        const { error: fe } = await supabase.from('farmer_profiles').upsert({
          id:           userId,
          farm_name:    profile.farmName?.trim()     || null,
          farm_size:    parseFloat(profile.farmSize) || null,
          crop_types:   toArr(profile.cropTypes),
          village:      profile.village?.trim()      || null,
          district:     profile.district?.trim()     || null,
          state:        profile.state?.trim()        || null,
          soil_type:    profile.soilType?.trim()     || null,
          experience:   parseInt(profile.experience) || null,
          bank_account: profile.bankAccount?.trim()  || null,
          ifsc_code:    profile.ifsc?.trim()         || null,
        }, { onConflict: 'id' })
        if (fe) console.warn('[Register] farmer_profiles upsert:', fe.message)
      }

      if (role === 'trader') {
        const { error: te } = await supabase.from('trader_profiles').upsert({
          id:              userId,
          business_name:   profile.businessName?.trim()  || null,
          gst_number:      profile.gstNumber?.trim()     || null,
          trade_type:      profile.tradeType?.trim()     || null,
          city:            profile.city?.trim()          || null,
          state:           profile.state?.trim()         || null,
          experience:      parseInt(profile.experience)  || null,
          preferred_crops: toArr(profile.preferredCrops),
          bank_account:    profile.bankAccount?.trim()   || null,
          ifsc_code:       profile.ifsc?.trim()          || null,
        }, { onConflict: 'id' })
        if (te) console.warn('[Register] trader_profiles upsert:', te.message)
      }

      if (role === 'logistics') {
        // This app uses "logistics" only. We still handle DB column-name drift by sending
        // both common variants and retrying by dropping missing columns when Supabase returns 42703/PGRST204.
        const { error: me } = await upsertWithMissingColumnFallback('logistics_profiles', {
          id:             userId,
          vehicle_type:   profile.vehicleType?.trim()   || null,
          vehicle_number: profile.vehicleNumber?.trim() || null,
          capacity_kg:    parseFloat(profile.capacity)  || null,
          license_number: profile.licenseNumber?.trim() || null,
          city:           profile.city?.trim()          || null,
          state:          profile.state?.trim()         || null,
          // both variants; one will be dropped if the column doesn't exist
          service_radius:    parseInt(profile.serviceRadius) || null,
          service_radius_km: parseInt(profile.serviceRadius) || null,
          experience:        parseInt(profile.experience)  || null,
          experience_years:  parseInt(profile.experience)  || null,
          bank_account:   profile.bankAccount?.trim()   || null,
          ifsc_code:      profile.ifsc?.trim()          || null,
        })
        if (me) console.warn('[Register] logistics_profiles upsert:', me.message)
      }

      // ── 5. Success ────────────────────────────────────────────────────
      notify('🎉 Account created! Please check your email to verify, then sign in.', 'success')
      navigate('/login')

    } catch (err) {
      console.error('[Register] Unexpected error:', err)
      notify('Unexpected error: ' + err.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const selRole = ROLES.find(r => r.id === role)

  return (
    <div style={{ minHeight:'100vh', display:'flex', background:'#f4f7f4', fontFamily:"'DM Sans',sans-serif" }}>

      {/* ── Sidebar ── */}
      <div style={{
        width:360, flexShrink:0,
        background:'linear-gradient(160deg,#1a4d2e 0%,#2d7a4f 55%,#1a4d2e 100%)',
        display:'flex', flexDirection:'column', justifyContent:'center',
        padding:'48px 32px', position:'relative', overflow:'hidden',
      }}>
        {[...Array(8)].map((_,i)=>(
          <div key={i} style={{ position:'absolute', width:4, height:4, borderRadius:'50%', background:'rgba(255,255,255,0.1)', top:`${10+i*11}%`, left:i%2===0?'5%':'88%' }} />
        ))}
        <div style={{ position:'relative', zIndex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:40 }}>
            <div style={{ width:40, height:40, borderRadius:10, background:'rgba(255,255,255,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18 }}>🌿</div>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, fontSize:17, color:'#fff' }}>Agritrust 360</div>
              <div style={{ fontSize:11, color:'rgba(255,255,255,0.45)' }}>Farm to Market Platform</div>
            </div>
          </div>
          <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:26, fontWeight:800, color:'#fff', lineHeight:1.3, marginBottom:12 }}>
            Join the<br /><span style={{ color:'#f4a025' }}>Agritrust 360</span><br />Community
          </h1>
          <p style={{ color:'rgba(255,255,255,0.55)', fontSize:13, lineHeight:1.7, marginBottom:32 }}>
            Connect directly with farmers, traders, and logisticss in a transparent escrow-backed marketplace.
          </p>
          {STEPS.map((s,i)=>(
            <div key={i} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
              <div style={{
                width:24, height:24, borderRadius:'50%', flexShrink:0,
                display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700,
                background: i<step?'#f4a025':i===step?'#fff':'rgba(255,255,255,0.1)',
                color:      i<step?'#fff'   :i===step?'#1a4d2e':'rgba(255,255,255,0.35)',
              }}>{i<step?'✓':i+1}</div>
              <span style={{ fontSize:13, fontWeight:i===step?700:400, color:i===step?'#fff':'rgba(255,255,255,0.45)' }}>{s}</span>
            </div>
          ))}
          <div style={{ marginTop:36, paddingTop:24, borderTop:'1px solid rgba(255,255,255,0.1)', fontSize:13, color:'rgba(255,255,255,0.5)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color:'#f4a025', fontWeight:700, textDecoration:'none' }}>Sign in →</Link>
          </div>
        </div>
      </div>

      {/* ── Main ── */}
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 24px', overflowY:'auto' }}>
        <div style={{ width:'100%', maxWidth:560 }}>

          {/* STEP 0 */}
          {step===0 && (
            <div>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'#1a2e1a', marginBottom:6 }}>Who are you?</h2>
              <p style={{ color:'#6b7f6b', marginBottom:24, fontSize:14 }}>Select your role to get a tailored experience.</p>
              {ROLES.map(r=>(
                <div key={r.id} onClick={()=>{setRole(r.id);setErrors({})}} style={{
                  padding:'16px 18px', borderRadius:14, cursor:'pointer', marginBottom:12,
                  border:`2px solid ${role===r.id?r.color:'#d1ddd1'}`,
                  background:role===r.id?r.bg:'#fff',
                  display:'flex', alignItems:'center', gap:14, transition:'all 0.2s',
                  boxShadow:role===r.id?`0 0 0 3px ${r.color}20`:'none',
                }}>
                  <div style={{ width:46, height:46, borderRadius:11, flexShrink:0, fontSize:22, display:'flex', alignItems:'center', justifyContent:'center', background:role===r.id?r.color:'#f0f7f0', transition:'all 0.2s' }}>{r.icon}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:15, color:'#1a2e1a', marginBottom:2 }}>{r.label}</div>
                    <div style={{ fontSize:13, color:'#6b7f6b' }}>{r.description}</div>
                  </div>
                  <div style={{ width:20, height:20, borderRadius:'50%', flexShrink:0, border:`2px solid ${role===r.id?r.color:'#d1ddd1'}`, background:role===r.id?r.color:'transparent', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#fff' }}>{role===r.id?'✓':''}</div>
                </div>
              ))}
              {errors.role && <p style={ers}>{errors.role}</p>}
              <button onClick={next} style={{ width:'100%', padding:'13px', borderRadius:12, border:'none', background:'#2d7a4f', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer', marginTop:16 }}>
                Continue as {selRole?.label||'...'} →
              </button>
            </div>
          )}

          {/* STEP 1 */}
          {step===1 && (
            <div>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'#1a2e1a', marginBottom:6 }}>{selRole?.icon} Account Details</h2>
              <p style={{ color:'#6b7f6b', marginBottom:24, fontSize:14 }}>These credentials will be used to log in.</p>
              <div style={g2}>
                {[
                  { key:'name',     label:'Full Name *',        placeholder:'e.g. Rajan Patel',  type:'text',     span:2 },
                  { key:'email',    label:'Email Address *',    placeholder:'you@example.com',   type:'email',    span:1 },
                  { key:'phone',    label:'Phone Number *',     placeholder:'10-digit number',   type:'tel',      span:1 },
                  { key:'password', label:'Password *',         placeholder:'Minimum 6 chars',   type:'password', span:1 },
                  { key:'confirm',  label:'Confirm Password *', placeholder:'Re-enter password', type:'password', span:1 },
                ].map(f=>(
                  <div key={f.key} style={{...fld, gridColumn:`span ${f.span}`}}>
                    <label style={lbl}>{f.label}</label>
                    <input style={inp(errors[f.key])} type={f.type} placeholder={f.placeholder} value={account[f.key]}
                      onChange={e=>setAcc(f.key, f.key==='phone'?e.target.value.replace(/\D/g,'').slice(0,10):e.target.value)} />
                    {errors[f.key]&&<span style={ers}>{errors[f.key]}</span>}
                  </div>
                ))}
              </div>
              <div style={{ display:'flex', gap:12, marginTop:4 }}>
                <button onClick={back} style={{ flex:1, padding:'13px', borderRadius:12, border:'1.5px solid #d1ddd1', background:'#fff', fontSize:14, fontWeight:600, cursor:'pointer', color:'#333' }}>← Back</button>
                <button onClick={next} style={{ flex:2, padding:'13px', borderRadius:12, border:'none', background:'#2d7a4f', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>Next: Profile Details →</button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step===2 && role && (
            <div>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'#1a2e1a', marginBottom:6 }}>
                {selRole?.icon} {selRole?.label} Profile
              </h2>
              <p style={{ color:'#6b7f6b', marginBottom:24, fontSize:14 }}>
                {role==='farmer'?'Tell us about your farm and crops.':role==='trader'?'Tell us about your trading business.':'Tell us about your vehicle and services.'}
              </p>
              <div style={g2}>
                {ROLE_FIELDS[role].map(f=>(
                  <div key={f.key} style={{...fld, gridColumn:`span ${f.span||1}`}}>
                    <label style={lbl}>{f.label}{f.required&&<span style={{ color:'#ef4444' }}> *</span>}</label>
                    <input style={inp(errors[f.key])} type={f.type||'text'} placeholder={f.placeholder}
                      value={profile[f.key]||''} onChange={e=>setPro(f.key,e.target.value)} />
                    {errors[f.key]&&<span style={ers}>{errors[f.key]}</span>}
                  </div>
                ))}
              </div>
              <div style={{ display:'flex', gap:12, marginTop:4 }}>
                <button onClick={back} style={{ flex:1, padding:'13px', borderRadius:12, border:'1.5px solid #d1ddd1', background:'#fff', fontSize:14, fontWeight:600, cursor:'pointer', color:'#333' }}>← Back</button>
                <button onClick={next} style={{ flex:2, padding:'13px', borderRadius:12, border:'none', background:'#2d7a4f', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>Review & Submit →</button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step===3 && (
            <div>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:'#1a2e1a', marginBottom:6 }}>Review & Submit</h2>
              <p style={{ color:'#6b7f6b', marginBottom:20, fontSize:14 }}>Check your details before creating the account.</p>

              <div style={{ padding:'14px 16px', borderRadius:12, background:selRole?.bg, border:`1.5px solid ${selRole?.color}30`, marginBottom:16, display:'flex', alignItems:'center', gap:12 }}>
                <span style={{ fontSize:22 }}>{selRole?.icon}</span>
                <div>
                  <div style={{ fontWeight:700, color:selRole?.color, fontSize:14 }}>Registering as {selRole?.label}</div>
                  <div style={{ fontSize:12, color:'#6b7f6b' }}>{selRole?.description}</div>
                </div>
              </div>

              <div style={{ padding:'16px', borderRadius:12, border:'1.5px solid #d1ddd1', background:'#fff', marginBottom:14 }}>
                <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:'#1a2e1a' }}>👤 Account Information</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px 16px', fontSize:13 }}>
                  {[['Name',account.name],['Email',account.email],['Phone',account.phone]].map(([l,v])=>(
                    <div key={l}><span style={{ color:'#6b7f6b' }}>{l}: </span><strong>{v}</strong></div>
                  ))}
                </div>
              </div>

              <div style={{ padding:'16px', borderRadius:12, border:'1.5px solid #d1ddd1', background:'#fff', marginBottom:20 }}>
                <div style={{ fontWeight:700, fontSize:13, marginBottom:10, color:'#1a2e1a' }}>{selRole?.icon} {selRole?.label} Details</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px 16px', fontSize:13 }}>
                  {ROLE_FIELDS[role]?.filter(f=>profile[f.key]).map(f=>(
                    <div key={f.key} style={{ gridColumn:f.span===2?'1/-1':'auto' }}>
                      <span style={{ color:'#6b7f6b' }}>{f.label}: </span><strong>{profile[f.key]}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display:'flex', gap:12 }}>
                <button onClick={back} style={{ flex:1, padding:'13px', borderRadius:12, border:'1.5px solid #d1ddd1', background:'#fff', fontSize:14, fontWeight:600, cursor:'pointer', color:'#333' }}>← Back</button>
                <button onClick={handleSubmit} disabled={loading} style={{ flex:2, padding:'13px', borderRadius:12, border:'none', background:loading?'#9cb9a6':'#2d7a4f', color:'#fff', fontSize:14, fontWeight:700, cursor:loading?'not-allowed':'pointer', transition:'background 0.2s' }}>
                  {loading ? '⏳ Creating Account...' : '✓ Create Account'}
                </button>
              </div>
              <p style={{ textAlign:'center', fontSize:12, color:'#6b7f6b', marginTop:12 }}>
                By registering you agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
