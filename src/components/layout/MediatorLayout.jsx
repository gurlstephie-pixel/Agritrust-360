// src/components/layout/MediatorLayout.jsx

import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'   // ✅ FIXED PATH

const NAV = [
  { path: 'dashboard', icon: '📊', label: 'Dashboard' },
  { path: 'tasks', icon: '📋', label: 'Assigned Tasks' },
  { path: 'verify', icon: '🔍', label: 'Verify Quality' },
  { path: 'payments', icon: '💰', label: 'Payments' },
  { path: 'ai-insights', icon: '🤖', label: 'AI Insights' },
]

export default function MediatorLayout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        background: '#f5f0ff',
        fontFamily: "'Inter',sans-serif",
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          width: 248,
          background: '#1e1a2e',
          display: 'flex',
          flexDirection: 'column',
          flexShrink: 0,
        }}
      >
        {/* Logo */}
        <div
          style={{
            padding: '24px 20px 20px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background:
                  'linear-gradient(135deg,#7c3aed,#f4a025)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
              }}
            >
              🌿
            </div>

            <div>
              <div
                style={{
                  color: '#fff',
                  fontFamily: "'Syne',sans-serif",
                  fontWeight: 900,
                  fontSize: 16,
                }}
              >
                Agritrust 360
              </div>
              <div
                style={{
                  color: 'rgba(255,255,255,0.45)',
                  fontSize: 11,
                }}
              >
                Farm to Market
              </div>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom:
              '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background:
                'linear-gradient(135deg,#7c3aed,#5b21b6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 800,
              fontSize: 14,
              flexShrink: 0,
            }}
          >
            {user?.name?.[0] || 'M'}
          </div>

          <div style={{ minWidth: 0 }}>
            <div
              style={{
                color: '#fff',
                fontWeight: 700,
                fontSize: 13,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {user?.name || 'Mediator'}
            </div>
            <div
              style={{
                color: 'rgba(255,255,255,0.45)',
                fontSize: 11,
              }}
            >
              Mediator
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav
          style={{
            flex: 1,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.10em',
              color: 'rgba(255,255,255,0.35)',
              textTransform: 'uppercase',
              padding: '8px 8px 4px',
            }}
          >
            Menu
          </div>

          {NAV.map((n) => (
            <NavLink
              key={n.path}
              to={`/mediator/${n.path}`}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px',
                borderRadius: 10,
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: isActive ? 700 : 500,
                background: isActive
                  ? 'rgba(124,58,237,0.35)'
                  : 'transparent',
                color: isActive
                  ? '#fff'
                  : 'rgba(255,255,255,0.60)',
                transition: 'all 0.15s',
              })}
            >
              <span>{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </nav>

        {/* Sign Out */}
        <div style={{ padding: '12px 12px 20px' }}>
          <button
            onClick={handleSignOut}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 10,
              border:
                '1px solid rgba(255,255,255,0.12)',
              background: 'transparent',
              color: 'rgba(255,255,255,0.55)',
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background =
                'rgba(220,38,38,0.15)'
              e.currentTarget.style.color = '#fc8181'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background =
                'transparent'
              e.currentTarget.style.color =
                'rgba(255,255,255,0.55)'
            }}
          >
            🚪 Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '28px 32px',
        }}
      >
        <Outlet />
      </main>
    </div>
  )
}