// src/components/escrow/EscrowStatusBadge.jsx
// Reusable pill badge — used across Trader, Farmer, and logistics pages

const BADGE = {
  pending:            { emoji: '⏳', label: 'Awaiting Payment',      bg: 'rgba(156,163,175,0.15)', color: '#6b7280'  },
  awaiting_payment:   { emoji: '🔄', label: 'Payment Initiated',     bg: 'rgba(41,128,185,0.12)',  color: '#2980b9'  },
  payment_held:       { emoji: '🔒', label: 'Held in Escrow',        bg: 'rgba(124,58,237,0.12)',  color: '#7c3aed'  },
  logistics_reviewing: { emoji: '🔍', label: 'logistics Reviewing',    bg: 'rgba(244,160,37,0.12)',  color: '#d97706'  },
  released:           { emoji: '✅', label: 'Funds Released',         bg: 'rgba(22,163,74,0.12)',   color: '#16a34a'  },
  refunded:           { emoji: '↩️', label: 'Refunded',              bg: 'rgba(107,114,128,0.12)', color: '#6b7280'  },
  failed:             { emoji: '❌', label: 'Payment Failed',         bg: 'rgba(220,38,38,0.10)',   color: '#dc2626'  },
}

export default function EscrowStatusBadge({ status, size = 'sm' }) {
  const cfg  = BADGE[status] || BADGE.pending
  const isLg = size === 'lg'
  return (
    <span style={{
      display:      'inline-flex',
      alignItems:   'center',
      gap:          5,
      padding:      isLg ? '7px 14px' : '4px 10px',
      borderRadius: 99,
      background:   cfg.bg,
      color:        cfg.color,
      fontWeight:   700,
      fontSize:     isLg ? 13 : 11,
      whiteSpace:   'nowrap',
    }}>
      {cfg.emoji} {cfg.label}
    </span>
  )
}