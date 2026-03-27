// Agritrust 360/src/lib/utils.js

/** Format a number as Indian Rupees: ₹1,24,500 */
export function formatINR(amount) {
  if (amount == null || isNaN(amount)) return '₹0'
  return '₹' + Number(amount).toLocaleString('en-IN')
}

/** Format a date string to readable form */
export function formatDate(dateStr) {
  if (!dateStr || dateStr === '—') return '—'
  const d = new Date(dateStr)
  if (isNaN(d)) return dateStr
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Return today's date as YYYY-MM-DD */
export function todayStr() {
  return new Date().toISOString().split('T')[0]
}

/** Clamp a number between min and max */
export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max)
}

/** Capitalise first letter of a string */
export function capitalize(str = '') {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/** Split a comma-separated string into a trimmed array */
export function splitComma(str = '') {
  return str.split(',').map(s => s.trim()).filter(Boolean)
}

/** Compute payment distribution from a total amount */
export function computePayouts(total) {
  const deposit  = Math.round(total * 0.10)
  const farmer   = Math.round(total * 0.85)
  const logistics = Math.round(total * 0.05)
  const platform = total - farmer - logistics
  return { deposit, farmer, logistics, platform }
}

/** Badge variant for listing status */
export function listingStatusBadge(status) {
  const map = {
    active:    'badge-green',
    bidding:   'badge-amber',
    upcoming:  'badge-blue',
    sold:      'badge-purple',
    draft:     '',
    cancelled: 'badge-red',
  }
  return map[status] || ''
}

/** Badge variant for bid status */
export function bidStatusBadge(status) {
  const map = { leading: 'badge-green', outbid: 'badge-red', won: 'badge-purple', active: 'badge-blue', cancelled: '' }
  return map[status] || ''
}

/** Badge variant for transaction status */
export function txnStatusBadge(status) {
  const map = {
    pending_deposit:   'badge-red',
    deposit_paid:      'badge-amber',
    logistics_assigned: 'badge-blue',
    in_transit:        'badge-amber',
    delivered:         'badge-green',
    settled:           'badge-purple',
  }
  return map[status] || ''
}

/** Human-readable transaction status */
export function txnStatusLabel(status) {
  const map = {
    pending_deposit:   '⏳ Awaiting Deposit',
    deposit_paid:      '💳 Deposit Paid',
    logistics_assigned: '🚚 logistics Assigned',
    in_transit:        '🚛 In Transit',
    delivered:         '✅ Delivered',
    settled:           '💰 Settled',
  }
  return map[status] || status
}

/** Generate a simple unique id */
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}