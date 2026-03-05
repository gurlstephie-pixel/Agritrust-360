// src/layout/FarmerLayout.jsx
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'

const NAV = [
  { path:'dashboard',   icon:'📊', label:'Dashboard' },
  { path:'listings',    icon:'📋', label:'My Listings' },
  { path:'bids',        icon:'🤝', label:'Bids Received' },
  { path:'payments',    icon:'💰', label:'Payments' },
  { path:'ai-insights', icon:'🤖', label:'AI Insights' },
]

export default function FarmerLayout() {
  const { user, signOut } = useAuth()   // ✅ CORRECT NAME
  const navigate = useNavigate()

  const handleSignOut = async () => {
    try {
      await signOut()                   // ✅ CORRECT FUNCTION
      navigate('/login')
    } catch (err) {
      console.error('Sign out error:', err)
    }
  }

  return (
    <div style={{ display:'flex', height:'100vh', background:'#f4f6f0', fontFamily:"'Inter',sans-serif" }}>
      
      <aside style={{ width:248, background:'#1a2e1a', display:'flex', flexDirection:'column' }}>

        {/* Logo */}
        <div style={{ padding:'24px 20px 20px', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{
              width:38,
              height:38,
              borderRadius:12,
              background:'linear-gradient(135deg,#2d7a4f,#f4a025)',
              display:'flex',
              alignItems:'center',
              justifyContent:'center',
              fontSize:20
            }}>🌿</div>
            <div>
              <div style={{ color:'#fff', fontWeight:900, fontSize:16 }}>Agritrust 360</div>
              <div style={{ color:'rgba(255,255,255,0.45)', fontSize:11 }}>Farm to Market</div>
            </div>
          </div>
        </div>

        {/* User */}
        <div style={{ padding:'16px 20px', borderBottom:'1px solid rgba(255,255,255,0.08)', display:'flex', gap:10 }}>
          <div style={{
            width:36,
            height:36,
            borderRadius:10,
            background:'linear-gradient(135deg,#2d7a4f,#16a34a)',
            display:'flex',
            alignItems:'center',
            justifyContent:'center',
            color:'#fff',
            fontWeight:800
          }}>
            {user?.name?.[0] || 'F'}
          </div>
          <div>
            <div style={{ color:'#fff', fontWeight:700, fontSize:13 }}>
              {user?.name || 'Farmer'}
            </div>
            <div style={{ color:'rgba(255,255,255,0.45)', fontSize:11 }}>
              {user?.role || 'Farmer'}
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'12px', display:'flex', flexDirection:'column', gap:4 }}>
          {NAV.map(n => (
            <NavLink
              key={n.path}
              to={`/farmer/${n.path}`}
              style={({ isActive }) => ({
                display:'flex',
                alignItems:'center',
                gap:10,
                padding:'10px 12px',
                borderRadius:10,
                textDecoration:'none',
                fontSize:14,
                fontWeight:isActive?700:500,
                background:isActive?'rgba(45,122,79,0.35)':'transparent',
                color:isActive?'#fff':'rgba(255,255,255,0.60)',
              })}
            >
              <span>{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>

        {/* Sign Out */}
        <div style={{ padding:'12px' }}>
          <button
            onClick={handleSignOut}
            style={{
              width:'100%',
              padding:'10px',
              borderRadius:10,
              border:'1px solid rgba(255,255,255,0.12)',
              background:'transparent',
              color:'rgba(255,255,255,0.55)',
              cursor:'pointer'
            }}
          >
            🚪 Sign Out
          </button>
        </div>
      </aside>

      <main style={{ flex:1, overflowY:'auto', padding:'28px 32px' }}>
        <Outlet />
      </main>
    </div>
  )
}