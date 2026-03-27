import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

const ROLE_HOME = {
  farmer: '/farmer/dashboard',
  trader: '/trader/dashboard',
  logistics: '/logistics/dashboard'
}

function normalizeRole(role) {
  if (!role) return 'farmer'
  const normalized = String(role).trim().toLowerCase()
  if (normalized === 'mediator') return 'logistics'
  return normalized
}

const DEMO_USERS = [
  {
    role: 'farmer',
    name: 'Rajan Patel',
    icon: '🌾',
    email: 'farmer@demo.com',
    password: 'demo123',
  },
  {
    role: 'trader',
    name: 'Arjun Mehta',
    icon: '🏪',
    email: 'trader@demo.com',
    password: 'demo123',
  },
  {
    role: 'logistics',
    name: 'Priya Sharma',
    icon: '🚚',
    email: 'logistics@demo.com',
    password: 'demo123',
  },
]

export default function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  /* ✅ Redirect AFTER user state updates */
  useEffect(() => {
    if (!user?.role) return
    const userRole = normalizeRole(user.role)
    navigate(ROLE_HOME[userRole] || '/farmer', { replace: true })
  }, [user, navigate])

  /* ✅ Normal Login */
  async function handleLogin(e) {
    e?.preventDefault()
    if (loading) return

    setLoading(true)
    setError('')

    const result = await login(email, password)

    if (result?.error) {
      setError(result.error)
    }

    setLoading(false)
  }

  /* ✅ Demo Login — NO state timing issue */
  async function handleDemo(demo) {
    if (loading) return

    setLoading(true)
    setError('')

    const result = await login(demo.email, demo.password)

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'linear-gradient(135deg, #1a4d2e 0%, #2d7a4f 50%, #d4a017 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'DM Sans', sans-serif",
        padding: 20,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 460,
          background: '#ffffff',
          borderRadius: 24,
          padding: '40px 32px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.15)',
          textAlign: 'center',
        }}
      >
        {/* Logo */}
        <div
          style={{
            width: 70,
            height: 70,
            borderRadius: 18,
            background: '#1a4d2e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 30,
            margin: '0 auto 18px',
            color: '#fff',
          }}
        >
          🌿
        </div>

        <h1
          style={{
            fontFamily: "'Syne', sans-serif",
            fontSize: 28,
            fontWeight: 800,
            marginBottom: 4,
          }}
        >
          Agritrust 360
        </h1>

        <p style={{ color: '#6b7f6b', fontSize: 14, marginBottom: 28 }}>
          Farm to Market Platform
        </p>

        {/* DEMO LOGIN */}
        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#6b7f6b',
              marginBottom: 12,
              letterSpacing: 1,
            }}
          >
            QUICK DEMO LOGIN
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            {DEMO_USERS.map((demo) => (
              <div
                key={demo.role}
                onClick={() => handleDemo(demo)}
                style={{
                  flex: 1,
                  border: '1px solid #e3e8e3',
                  borderRadius: 14,
                  padding: '14px 10px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{ fontSize: 22 }}>{demo.icon}</div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 13,
                    marginTop: 4,
                  }}
                >
                  {demo.role.charAt(0).toUpperCase() +
                    demo.role.slice(1)}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#6b7f6b',
                  }}
                >
                  {demo.name}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 20,
          }}
        >
          <div style={{ flex: 1, height: 1, background: '#e3e8e3' }} />
          <span style={{ fontSize: 12, color: '#6b7f6b' }}>
            or sign in with email
          </span>
          <div style={{ flex: 1, height: 1, background: '#e3e8e3' }} />
        </div>

        {/* LOGIN FORM */}
        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: 14, textAlign: 'left' }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 10,
                border: '1px solid #d1ddd1',
                marginTop: 4,
              }}
            />
          </div>

          <div style={{ marginBottom: 18, textAlign: 'left' }}>
            <label style={{ fontSize: 13, fontWeight: 600 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 10,
                border: '1px solid #d1ddd1',
                marginTop: 4,
              }}
            />
          </div>

          {error && (
            <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px',
              borderRadius: 12,
              border: 'none',
              background: '#1a4d2e',
              color: '#fff',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            {loading ? 'Signing In...' : 'Sign In →'}
          </button>
        </form>

        {/* Register */}
        <div style={{ marginTop: 18, fontSize: 13 }}>
          Don't have an account?{' '}
          <span
            onClick={() => navigate('/register')}
            style={{
              color: '#1a4d2e',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Register
          </span>
        </div>
      </div>
    </div>
  )
}
