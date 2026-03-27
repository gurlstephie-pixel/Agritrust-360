// src/context/NotificationContext.jsx
import { createContext, useContext, useState, useCallback } from 'react'

export const NotificationContext = createContext(null)

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const notify = useCallback((message, type = 'success', duration = 3500) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
    setToasts(prev => [...prev, { id, message, type }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration)
  }, [])

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const COLORS = { success: '#16a34a', error: '#dc2626', info: '#2980b9', warning: '#f4a025' }
  const ICONS  = { success: '✅',      error: '❌',      info: 'ℹ️',      warning: '⚠️'    }

  return (
    <NotificationContext.Provider value={{ toasts, notify, dismiss }}>
      {children}

      {/* Toast container */}
      <div style={{
        position:      'fixed',
        top:           20,
        right:         20,
        zIndex:        9999,
        display:       'flex',
        flexDirection: 'column',
        gap:           8,
        pointerEvents: 'none',
      }}>
        {toasts.map(t => (
          <div
            key={t.id}
            onClick={() => dismiss(t.id)}
            style={{
              background:    '#fff',
              border:        `1.5px solid ${COLORS[t.type] || COLORS.info}30`,
              borderLeft:    `4px solid ${COLORS[t.type] || COLORS.info}`,
              borderRadius:  12,
              padding:       '12px 16px',
              boxShadow:     '0 4px 20px rgba(0,0,0,0.12)',
              cursor:        'pointer',
              display:       'flex',
              alignItems:    'center',
              gap:           10,
              fontSize:      14,
              fontWeight:    500,
              maxWidth:      340,
              pointerEvents: 'all',
              animation:     'toastSlideIn 0.3s ease',
            }}
          >
            <span style={{ fontSize: 16, flexShrink: 0 }}>{ICONS[t.type] || ICONS.info}</span>
            <span style={{ color: '#1f2937', flex: 1 }}>{t.message}</span>
            <span style={{ fontSize: 16, color: '#9ca3af', flexShrink: 0 }}>✕</span>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateX(20px); }
          to   { opacity: 1; transform: translateX(0);    }
        }
      `}</style>
    </NotificationContext.Provider>
  )
}

// ── Hook — this is what BidsReceived, MyListings etc. import ──
export function useNotification() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotification must be used inside <NotificationProvider>')
  return ctx
}