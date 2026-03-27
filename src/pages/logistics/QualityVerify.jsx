import { useEffect, useState } from 'react'
import { useAuth } from '../../hooks/useAuth.js'
import { supabase } from '../../lib/supabase.js'
import { useNotification } from '../../hooks/useNotification.js'
import VerifyForm from '../../components/logistics/VerifyForm.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import { rejectAndRefund } from '../../services/escrowService.js'

export default function QualityVerify() {
  const { user, isDemoUser } = useAuth()
  const { notify } = useNotification()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [initialLoaded, setInitialLoaded] = useState(false)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (isDemoUser) {
      import('../../lib/constants.js')
        .then(({ MOCK_LISTINGS }) => {
          setListings(MOCK_LISTINGS || [])
          setLoading(false)
        })
        .catch(() => {
          setListings([])
          setLoading(false)
        })
      return
    }

    if (!user?.id) {
      setListings([])
      setLoading(false)
      return
    }

    let cancelled = false
    const fetchPendingVerification = async () => {
      if (!initialLoaded) setLoading(true)
      try {
        const { data, error } = await supabase
          .from('listings')
          .select('*')
          .in('status', ['active', 'pending'])
          .order('created_at', { ascending: false })

        if (error) throw error
        if (!cancelled) setListings(data || [])
      } catch (err) {
        console.error('QualityVerify fetch error:', err)
        notify('Failed to load listings for verification', 'error')
        if (!cancelled) setListings([])
      } finally {
        if (!cancelled) {
          setLoading(false)
          setInitialLoaded(true)
        }
      }
    }

    fetchPendingVerification()
    const timer = setInterval(fetchPendingVerification, 10000)
    window.addEventListener('focus', fetchPendingVerification)

    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('focus', fetchPendingVerification)
    }
  }, [isDemoUser, user?.id, notify, initialLoaded])

  const handleApprove = async () => {
    if (!selected) return

    setListings(prev => prev.map(l => l.id === selected.id ? { ...l, status: 'active' } : l))
    setSelected(null)
    notify('Listing verified', 'success')

    if (!isDemoUser) {
      const { error } = await supabase
        .from('listings')
        .update({
          status: 'active',
          logistics_id: user.id,
        })
        .eq('id', selected.id)
      if (error) {
        notify('Failed to save verification', 'error')
        console.error(error)
      }
    }
  }

  const handleFlag = async (notes = '') => {
    if (!selected) return

    setListings(prev => prev.map(l => l.id === selected.id ? { ...l, status: 'cancelled' } : l))
    setSelected(null)
    notify('Listing flagged and cancelled', 'warning')

    if (!isDemoUser) {
      try {
        const uid = user?.supabaseId || user?.id

        // If there's an escrow-held transaction for this listing, flagging should refund it.
        // This is best-effort (depends on your transactions RLS allowing logistics updates).
        const { data: txn, error: tErr } = await supabase
          .from('transactions')
          .select('*')
          .eq('listing_id', selected.id)
          .in('escrow_status', ['payment_held', 'logistics_reviewing'])
          .order('created_at', { ascending: false })
          .maybeSingle()

        if (!tErr && txn && uid) {
          await rejectAndRefund({ transaction: txn, logisticsId: uid, reason: notes || 'Flagged during quality verification' })
        }

        const { error } = await supabase
          .from('listings')
          .update({
            status: 'cancelled',
            logistics_id: uid,
          })
          .eq('id', selected.id)

        if (error) throw error
      } catch (error) {
        notify('Failed to flag listing', 'error')
        console.error(error)
      }
    }
  }

  const toVerify = listings.filter(l => ['active', 'pending'].includes(l.status))

  if (loading && !initialLoaded) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div>Loading listings for verification...</div>
      </div>
    )
  }

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">Quality Verification</div>
          <div className="section-sub">Verify produce quality before delivery</div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'flex-start', gap: 24 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
            Pending Verification ({toVerify.length})
          </div>

          {toVerify.length === 0 ? (
            <EmptyState
              icon="OK"
              title="Nothing to verify"
              description={isDemoUser ? 'No mock listings pending in demo mode.' : 'No listings currently need verification.'}
            />
          ) : (
            toVerify.map(l => (
              <div
                key={l.id}
                className="card card-p"
                style={{
                  marginBottom: 12,
                  cursor: 'pointer',
                  border: `2px solid ${selected?.id === l.id ? 'var(--primary)' : 'var(--border)'}`,
                  transition: 'border-color 0.2s',
                }}
                onClick={() => setSelected(l)}
              >
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <img
                    src={l.image_url || 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'}
                    alt={l.crop || 'Produce'}
                    style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }}
                    onError={e => {
                      e.target.src = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'
                    }}
                  />
                  <div>
                    <div style={{ fontWeight: 600 }}>{l.crop || 'Produce'}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {l.farmer_name || 'Farmer'} - {l.quantity_kg || 0} kg
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{l.location || '-'}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div>
          {selected ? (
            <VerifyForm
              listing={selected}
              onApprove={handleApprove}
              onFlag={handleFlag}
            />
          ) : (
            <div className="card card-p" style={{ textAlign: 'center', padding: 48 }}>
              <div style={{ fontWeight: 700, marginTop: 16, fontSize: 16 }}>Select a listing to verify</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
