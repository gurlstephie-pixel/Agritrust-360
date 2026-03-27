// src/components/auth/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'

const ROLE_HOME = {
  farmer: '/farmer/dashboard',
  trader: '/trader/dashboard',
  logistics: '/logistics/dashboard',
}

function normalizeRole(role) {
  if (!role) return 'farmer'
  const normalized = String(role).trim().toLowerCase()
  if (normalized === 'mediator') return 'logistics'
  return normalized
}

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()

  /* 🔄 Loading */
  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            border: '4px solid #e5e7eb',
            borderTopColor: '#1a4d2e',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <div style={{ fontSize: 14, color: '#6b7280', fontWeight: 600 }}>
          Loading Agritrust 360…
        </div>
        <style>{`@keyframes spin { to { transform:rotate(360deg) } }`}</style>
      </div>
    )
  }

  /* 🚫 Not logged in */
  if (!user) {
    return <Navigate to="/login" replace />
  }

  /* ✅ Normalize role */
  const userRole = normalizeRole(user.role)

  /* 🔐 Role check */
  if (role && userRole !== role) {
    return (
      <Navigate
        to={ROLE_HOME[userRole] || '/login'}
        replace
      />
    )
  }

  return children
}
