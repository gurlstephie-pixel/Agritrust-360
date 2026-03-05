// Agritrust 360/src/components/bidding/BidModal.jsx
import { useState } from 'react'
import Modal from '../ui/Modal.jsx'
import { formatINR } from '../../lib/utils.js'
import { IconGavel } from '../ui/Icons.jsx'

export default function BidModal({ open, onClose, listing, onPlaceBid }) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')

  if (!listing) return null

  const floor = (listing.currentBid || listing.pricePerUnit || listing.pricePerKg || 0) + 1
  const qty   = parseInt(listing.quantity || 0)
  const total = amount ? Math.round(parseInt(amount) * qty) : 0
  const deposit = Math.round(total * 0.10)

  const handleSubmit = () => {
    const val = parseInt(amount)
    if (!amount || isNaN(val)) { setError('Please enter a valid bid amount.'); return }
    if (val < floor) { setError(`Bid must be at least ${formatINR(floor)} (above current bid).`); return }
    onPlaceBid(val)
    setAmount('')
    setError('')
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="🔨 Place Your Bid" maxWidth={440}>
      {/* Listing summary */}
      <div style={{ background:'var(--light)', borderRadius:12, padding:16, marginBottom:20 }}>
        <div style={{ fontWeight:700, fontSize:16 }}>{listing.crop}</div>
        <div style={{ color:'var(--muted)', fontSize:13, marginTop:4 }}>
          {listing.quantity} {listing.unit} · {listing.location}
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:14 }}>
          <div>
            <div style={{ fontSize:11, color:'var(--muted)' }}>Floor Price</div>
            <div style={{ fontWeight:700, color:'var(--accent)' }}>{formatINR(listing.pricePerUnit || listing.pricePerKg)}/{listing.unit}</div>
          </div>
          <div>
            <div style={{ fontSize:11, color:'var(--muted)' }}>Current Best</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:20 }}>
              {listing.currentBid ? formatINR(listing.currentBid) : '—'}
            </div>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontSize:11, color:'var(--muted)' }}>Bidders</div>
            <div style={{ fontWeight:700, fontSize:18 }}>{listing.bidCount || 0}</div>
          </div>
        </div>
      </div>

      {/* Bid input */}
      <div style={{ marginBottom:16 }}>
        <label className="label">Your Bid (₹ per {listing.unit})</label>
        <input className={`input${error ? ' error' : ''}`} type="number"
          value={amount} onChange={e => { setAmount(e.target.value); setError('') }}
          placeholder={`Min ₹${floor}`}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          style={{ fontSize:24, fontWeight:700, textAlign:'center', letterSpacing:'0.02em' }} />
        {error && <div className="field-error">{error}</div>}
      </div>

      {/* Live totals */}
      {amount && !isNaN(parseInt(amount)) && (
        <div className="anim-bidPop" style={{ background:'var(--primary-light)', borderRadius:12, padding:16, marginBottom:20 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
            <span style={{ fontSize:13, color:'var(--muted)' }}>Estimated Total ({listing.quantity} {listing.unit})</span>
            <span style={{ fontFamily:"'Syne',sans-serif", fontWeight:800, color:'var(--primary)', fontSize:18 }}>{formatINR(total)}</span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between' }}>
            <span style={{ fontSize:13, color:'var(--muted)' }}>10% Deposit on Win</span>
            <span style={{ fontWeight:700, color:'var(--accent)' }}>{formatINR(deposit)}</span>
          </div>
        </div>
      )}

      <div style={{ display:'flex', gap:10 }}>
        <button className="btn btn-outline" style={{ flex:1 }} onClick={onClose}>Cancel</button>
        <button className="btn btn-secondary" style={{ flex:2 }} onClick={handleSubmit}>
          <IconGavel size={16} /> Confirm Bid
        </button>
      </div>
    </Modal>
  )
}