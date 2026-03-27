// Agritrust 360/src/components/layout/Topbar.jsx
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import { IconBell } from '../ui/Icons.jsx'

const PAGE_TITLES = {
  '/farmer':              'Dashboard',
  '/farmer/listings':     'My Listings',
  '/farmer/listings/add': 'Add Listing',
  '/farmer/bids':         'Bids Received',
  '/farmer/payments':     'Payments',
  '/trader':              'Dashboard',
  '/trader/browse':       'Browse Crops',
  '/trader/bids':         'My Bids',
  '/trader/orders':       'My Orders',
  '/trader/payments':     'Payments',
  '/logistics':            'Dashboard',
  '/logistics/tasks':      'Assigned Tasks',
  '/logistics/verify':     'Verify Quality',
  '/logistics/payments':   'Payments',
}

const ROLE_META = {
  farmer:   { emoji: '🌾', label: 'Farmer',   cls: 'badge-green' },
  trader:   { emoji: '🏪', label: 'Trader',   cls: 'badge-amber' },
  logistics: { emoji: '🚚', label: 'logistics', cls: 'badge-blue'  },
}

export default function Topbar() {
  const { user } = useAuth()
  const { pathname } = useLocation()

  const title = PAGE_TITLES[pathname] || 'Agritrust 360'
  const role  = user?.role || 'farmer'   // set by AuthContext from DB
  const meta  = ROLE_META[role]          // correct per role

  const today = new Date().toLocaleDateString('en-IN', {
    weekday:'long', year:'numeric', month:'long', day:'numeric',
  })

  return (
    <header className="topbar">
      <div>
        <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:700, fontSize:18, color:'var(--text)' }}>{title}</div>
        <div style={{ fontSize:12, color:'var(--muted)', marginTop:1 }}>{today}</div>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:14 }}>
        <div style={{ position:'relative' }}>
          <button className="btn btn-ghost btn-icon" aria-label="Notifications">
            <IconBell size={18} />
          </button>
          <span className="notif-dot" />
        </div>

        {/* Role emoji avatar */}
        <div style={{ width:36, height:36, borderRadius:10, background:'var(--primary-light)', border:'2px solid rgba(26,107,60,0.20)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>
          {meta.emoji}
        </div>

        <div>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--text)' }}>{user?.name}</div>
          {/* Role badge — reads from meta, never hardcoded */}
          <span className={`badge ${meta.cls}`} style={{ fontSize:11 }}>
            {meta.label}
          </span>
        </div>
      </div>
    </header>
  )
}