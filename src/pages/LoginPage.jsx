// agriconnect/src/pages/LoginPage.jsx
import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

const ROLES = [
  { key:'farmer',   emoji:'🌾', label:'Farmer',   desc:'List & manage your produce',  color:'#1a6b3c' },
  { key:'trader',   emoji:'🏪', label:'Trader',   desc:'Browse & bid on crops',       color:'#f4a025' },
  { key:'mediator', emoji:'🚚', label:'Mediator', desc:'Facilitate & deliver orders', color:'#2980b9' },
]

const DEMO = {
  farmer:   { email:'farmer@demo.com',   password:'demo123' },
  trader:   { email:'trader@demo.com',   password:'demo123' },
  mediator: { email:'mediator@demo.com', password:'demo123' },
}

const ROLE_HOME = { farmer:'/farmer', trader:'/trader', mediator:'/mediator' }

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate        = useNavigate()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)

  // ✅ KEY FIX: watch for user to be fully loaded (including role),
  // THEN navigate. This prevents the double-click issue caused by
  // navigating before _loadProfile() finishes setting user.role.
  useEffect(() => {
    if (user?.role && loading) {
      setLoading(false)
      navigate(ROLE_HOME[user.role] || '/farmer')
    }
  }, [user?.role, user?.id])

  const doLogin = async (email, password) => {
    setLoading(true)
    setError('')
    const { error: err } = await login(email, password)

    if (err) {
      setLoading(false)
      if (err.toLowerCase().includes('not confirmed') || err.toLowerCase().includes('email not confirmed')) {
        setError('Please verify your email first. Check your inbox for a confirmation link.')
      } else if (err.toLowerCase().includes('invalid')) {
        setError('Email or password is incorrect.')
      } else {
        setError(err)
      }
    }
    // ✅ Do NOT navigate here — the useEffect above handles it
    // once user.role is populated by AuthContext._loadProfile()
  }

  const handleSubmit = () => {
    if (!email || !password) { setError('Please enter your email and password.'); return }
    doLogin(email, password)
  }

  const handleDemo = (roleKey) => {
    const creds = DEMO[roleKey]
    setEmail(creds.email)
    setPassword(creds.password)
    doLogin(creds.email, creds.password)
  }

  return (
    <div className="login-page">

      {/* ── LEFT panel ── */}
      <div className="login-left">
        <div style={{ position:'relative', zIndex:1, textAlign:'center', maxWidth:460 }}>
          <div style={{ display:'flex', alignItems:'center', gap:14, justifyContent:'center', marginBottom:52 }}>
            <div style={{ width:56, height:56, borderRadius:16, background:'rgba(244,160,37,0.18)', border:'2px solid rgba(244,160,37,0.35)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:26 }}>🌿</div>
            <div style={{ textAlign:'left' }}>
              <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:28, fontWeight:800, color:'#fff', letterSpacing:'-0.01em' }}>AgriConnect</h1>
              <p style={{ color:'rgba(255,255,255,0.45)', fontSize:13 }}>Farm to Market Platform</p>
            </div>
          </div>
          <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:42, fontWeight:800, color:'#fff', lineHeight:1.15, marginBottom:20 }}>
            Fair Prices.<br /><span style={{ color:'#f4a025' }}>Direct<br />Connections.</span>
          </h2>
          <p style={{ color:'rgba(255,255,255,0.50)', fontSize:16, lineHeight:1.75, marginBottom:48 }}>
            Empowering farmers, traders, and mediators with a transparent, escrow-backed marketplace for agricultural produce.
          </p>
          <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
            {['🌱 Zero Middlemen Margin','🔒 Escrow Payments','📊 Real-time Bidding'].map(t=>(
              <div key={t} style={{ background:'rgba(255,255,255,0.07)', padding:'8px 16px', borderRadius:30, color:'rgba(255,255,255,0.65)', fontSize:13, border:'1px solid rgba(255,255,255,0.10)' }}>{t}</div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT panel ── */}
      <div className="login-right">
        <div style={{ marginBottom:28 }}>
          <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:28, fontWeight:800, color:'var(--dark)', marginBottom:6 }}>Welcome back</h2>
          <p style={{ color:'var(--muted)', fontSize:15 }}>Sign in to continue to your dashboard</p>
        </div>

        {/* Demo buttons */}
        <div style={{ marginBottom:28 }}>
          <p style={{ fontSize:12, fontWeight:700, letterSpacing:'0.10em', color:'var(--muted)', textTransform:'uppercase', marginBottom:12 }}>Quick Demo Login</p>
          <div style={{ display:'flex', gap:10 }}>
            {ROLES.map(r => (
              <button key={r.key} onClick={() => handleDemo(r.key)} disabled={loading}
                style={{ flex:1, padding:'14px 8px', borderRadius:12, cursor: loading ? 'not-allowed' : 'pointer',
                  border:'2px solid var(--border)', background:'#fff', transition:'all 0.2s', textAlign:'center',
                  opacity: loading ? 0.6 : 1,
                }}
                onMouseEnter={e => { if (!loading) { e.currentTarget.style.borderColor=r.color; e.currentTarget.style.background=r.color+'0d' }}}
                onMouseLeave={e => { e.currentTarget.style.borderColor='var(--border)'; e.currentTarget.style.background='#fff' }}
              >
                <div style={{ fontSize:22, marginBottom:4 }}>{r.emoji}</div>
                <div style={{ fontSize:12, fontWeight:700, color:'var(--text)' }}>{r.label}</div>
                <div style={{ fontSize:10, color:'var(--muted)', marginTop:2 }}>{r.desc}</div>
              </button>
            ))}
          </div>
          <p style={{ fontSize:11, color:'var(--muted)', textAlign:'center', marginTop:8 }}>
            Demo data is preloaded · No real account needed
          </p>
        </div>

        {/* Divider */}
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
          <div style={{ flex:1, height:1, background:'var(--border)' }} />
          <span style={{ color:'var(--muted)', fontSize:13 }}>or sign in with your account</span>
          <div style={{ flex:1, height:1, background:'var(--border)' }} />
        </div>

        {/* Error */}
        {error && (
          <div style={{ background:'#fef2f2', color:'#dc2626', padding:'12px 16px', borderRadius:10, marginBottom:16, fontSize:13, border:'1px solid #fecaca', display:'flex', alignItems:'flex-start', gap:8 }}>
            <span>⚠️</span><span>{error}</span>
          </div>
        )}

        {/* Email */}
        <div style={{ marginBottom:14 }}>
          <label className="label">Email Address</label>
          <input className="input" type="email" value={email} placeholder="you@example.com"
            onChange={e => { setEmail(e.target.value); setError('') }}
            onKeyDown={e => e.key==='Enter' && handleSubmit()} />
        </div>

        {/* Password */}
        <div style={{ marginBottom:22 }}>
          <label className="label">Password</label>
          <input className="input" type="password" value={password} placeholder="••••••••"
            onChange={e => { setPassword(e.target.value); setError('') }}
            onKeyDown={e => e.key==='Enter' && handleSubmit()} />
        </div>

        {/* Sign In */}
        <button className="btn btn-primary btn-lg btn-full" onClick={handleSubmit} disabled={loading}>
          {loading && (
            <span style={{ width:16, height:16, border:'2px solid #fff', borderTopColor:'transparent', borderRadius:'50%', display:'inline-block', animation:'spin 0.7s linear infinite', marginRight:8 }} />
          )}
          {loading ? 'Signing in...' : 'Sign In →'}
        </button>

        {/* Register section */}
        <div style={{ marginTop:24, paddingTop:20, borderTop:'1px solid var(--border)' }}>
          <p style={{ fontSize:13, color:'var(--muted)', textAlign:'center', marginBottom:12 }}>
            New to AgriConnect? Create your account
          </p>
          <Link to="/register" style={{
            display:'flex', alignItems:'center', justifyContent:'center', gap:8,
            padding:'12px', borderRadius:12, border:'2px solid var(--primary)',
            color:'var(--primary)', fontWeight:700, fontSize:14, textDecoration:'none',
            transition:'all 0.2s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background='var(--primary)'; e.currentTarget.style.color='#fff' }}
            onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='var(--primary)' }}
          >
            🌱 Create a New Account →
          </Link>
          <div style={{ display:'flex', justifyContent:'center', gap:20, marginTop:12 }}>
            {ROLES.map(r => (
              <Link key={r.key} to={`/register?role=${r.key}`}
                style={{ fontSize:12, color:'var(--muted)', textDecoration:'none', transition:'color 0.15s' }}
                onMouseEnter={e => e.currentTarget.style.color=r.color}
                onMouseLeave={e => e.currentTarget.style.color='var(--muted)'}
              >{r.emoji} {r.label}</Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}