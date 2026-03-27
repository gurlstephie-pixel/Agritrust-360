// Agritrust 360/src/components/layout/Sidebar.jsx
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import {
  IconChart, IconPackage, IconPlus, IconGavel, IconRupee,
  IconSearch, IconTruck, IconShield, IconLogOut,
} from '../ui/Icons.jsx'

const NAV = {
  farmer: [
    { to: '/farmer',              label: 'Dashboard',     icon: <IconChart size={17} />   },
    { to: '/farmer/listings',     label: 'My Listings',   icon: <IconPackage size={17} /> },
    { to: '/farmer/listings/add', label: 'Add Listing',   icon: <IconPlus size={17} />    },
    { to: '/farmer/bids',         label: 'Bids Received', icon: <IconGavel size={17} />   },
    { to: '/farmer/payments',     label: 'Payments',      icon: <IconRupee size={17} />   },
  ],
  trader: [
    { to: '/trader',          label: 'Dashboard',    icon: <IconChart size={17} />   },
    { to: '/trader/browse',   label: 'Browse Crops', icon: <IconSearch size={17} />  },
    { to: '/trader/bids',     label: 'My Bids',      icon: <IconGavel size={17} />   },
    { to: '/trader/orders',   label: 'My Orders',    icon: <IconPackage size={17} /> },
    { to: '/trader/payments', label: 'Payments',     icon: <IconRupee size={17} />   },
  ],
  logistics: [
    { to: '/logistics',          label: 'Dashboard',      icon: <IconChart size={17} />  },
    { to: '/logistics/tasks',    label: 'Assigned Tasks', icon: <IconTruck size={17} />  },
    { to: '/logistics/verify',   label: 'Verify Quality', icon: <IconShield size={17} /> },
    { to: '/logistics/payments', label: 'Payments',       icon: <IconRupee size={17} />  },
  ],
}

const ROLE_META = {
  farmer:   { emoji: '🌾', label: 'Farmer',   color: '#1a6b3c' },
  trader:   { emoji: '🏪', label: 'Trader',   color: '#f4a025' },
  logistics: { emoji: '🚚', label: 'logistics', color: '#2980b9' },
}

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // user.role is set by AuthContext — 'farmer' | 'trader' | 'logistics'
  const role     = user?.role || 'farmer'
  const meta     = ROLE_META[role]      // correct emoji/label/color for this role
  const navItems = NAV[role] || NAV.farmer

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:20 }}>
          <div style={{ width:40, height:40, borderRadius:12, background:'rgba(244,160,37,0.18)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>🌿</div>
          <div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'#fff', fontSize:17 }}>Agritrust 360</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.40)' }}>Farm to Market</div>
          </div>
        </div>

        {/* User pill */}
        <div style={{ background:'rgba(255,255,255,0.06)', borderRadius:12, padding:'12px 14px', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:36, height:36, borderRadius:10, background:`${meta.color}30`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>
            {meta.emoji}
          </div>
          <div style={{ overflow:'hidden' }}>
            <div style={{ color:'#fff', fontSize:13, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
              {user?.name}
            </div>
            {/* Shows: "Trader · Mumbai" or "Farmer · Maharashtra" or just role */}
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.45)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
              {meta.label}{user?.location ? ` · ${user.location}` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Menu</div>
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === `/${role}`}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <button className="nav-item" onClick={handleLogout} style={{ color:'rgba(255,100,80,0.80)' }}>
          <IconLogOut size={17} color="currentColor" /> Sign Out
        </button>
      </div>
    </aside>
  )
}