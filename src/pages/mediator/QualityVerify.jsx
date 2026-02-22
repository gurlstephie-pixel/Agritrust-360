// src/pages/mediator/QualityVerify.jsx
import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { supabase } from '../../lib/supabase.js';
import { useNotification } from '../../hooks/useNotification.js';
import VerifyForm from '../../components/mediator/VerifyForm.jsx';   // ← keep your form component
import EmptyState from '../../components/ui/EmptyState.jsx';

export default function QualityVerify() {
  const { user, isDemoUser } = useAuth();
  const { notify } = useNotification();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (isDemoUser) {
      // For demo: load mock data (adjust source as needed)
      import('../../lib/constants.js').then(({ MOCK_LISTINGS }) => {
        setListings(MOCK_LISTINGS || []);
        setLoading(false);
      }).catch(() => {
        setListings([]);
        setLoading(false);
      });
      return;
    }

    // Real user → Supabase
    if (!user?.id) {
      setListings([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const fetchPendingVerification = async () => {
      try {
        // Safe query — uses existing columns + status
        // If columns don't exist yet → remove .is() filters temporarily
        const query = supabase
          .from('listings')
          .select('*')
          .in('status', ['active', 'bidding', 'pending_verification']);

        // Only add verification filters if columns exist (you can remove later)
        // .is('quality_verified', null)
        // .is('quality_flagged', null)

        const { data, error } = await query.order('created_at', { ascending: false });

        if (error) {
          console.error('Fetch error:', error);
          notify('Failed to load listings for verification', 'error');
          setListings([]);
        } else {
          setListings(data || []);
        }
      } catch (err) {
        console.error(err);
        setListings([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPendingVerification();
  }, [isDemoUser, user?.id, notify]);

  const handleApprove = async (notes, grade) => {
    if (!selected) return;

    // Optimistic update
    setListings(prev => prev.map(l =>
      l.id === selected.id ? { ...l, quality_verified: true, verified_grade: grade, verification_notes: notes } : l
    ));
    setSelected(null);
    notify(`Approved: ${grade || 'as declared'}`, 'success');

    if (!isDemoUser) {
      const { error } = await supabase
        .from('listings')
        .update({
          quality_verified: true,
          verified_grade: grade || null,
          verification_notes: notes || null,
          verified_at: new Date().toISOString(),
          verified_by: user.id,
          status: 'verified'
        })
        .eq('id', selected.id);

      if (error) {
        notify('Failed to save approval', 'error');
        console.error(error);
      }
    }
  };

  const handleFlag = async (notes) => {
    if (!selected) return;

    // Optimistic
    setListings(prev => prev.map(l =>
      l.id === selected.id ? { ...l, quality_flagged: true, verification_notes: notes } : l
    ));
    setSelected(null);
    notify('Listing flagged for review', 'warning');

    if (!isDemoUser) {
      const { error } = await supabase
        .from('listings')
        .update({
          quality_flagged: true,
          verification_notes: notes || null,
          status: 'rejected'
        })
        .eq('id', selected.id);

      if (error) {
        notify('Failed to flag listing', 'error');
      }
    }
  };

  const toVerify = listings.filter(l => 
    ['active', 'bidding', 'pending_verification'].includes(l.status)
  );

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div>Loading listings for verification...</div>
      </div>
    );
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
        {/* Left: list */}
        <div>
          <div style={{
            fontSize: 12, fontWeight: 700, color: 'var(--muted)',
            textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14
          }}>
            Pending Verification ({toVerify.length})
          </div>

          {toVerify.length === 0 ? (
            <EmptyState
              icon="✅"
              title="Nothing to verify"
              description={isDemoUser ? "No mock listings pending in demo mode." : "No listings currently need verification."}
            />
          ) : toVerify.map(l => (
            <div
              key={l.id}
              className="card card-p"
              style={{
                marginBottom: 12,
                cursor: 'pointer',
                border: `2px solid ${selected?.id === l.id ? 'var(--primary)' : 'var(--border)'}`,
                transition: 'border-color 0.2s'
              }}
              onClick={() => setSelected(l)}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <img
                  src={l.images?.[0] || 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'}
                  alt={l.crop_name}
                  style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }}
                  onError={e => e.target.src = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'}
                />
                <div>
                  <div style={{ fontWeight: 600 }}>{l.crop_name}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {l.farmer_name || 'Farmer'} · {l.quantity_kg} kg
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                    {l.location || '—'}
                  </div>
                </div>
                {l.quality_verified && <span className="badge badge-green" style={{ marginLeft: 'auto' }}>Verified</span>}
                {l.quality_flagged && <span className="badge badge-red" style={{ marginLeft: 'auto' }}>Flagged</span>}
              </div>
            </div>
          ))}
        </div>

        {/* Right: form or placeholder */}
        <div>
          {selected ? (
            <VerifyForm
              listing={selected}
              onApprove={handleApprove}
              onFlag={handleFlag}
            />
          ) : (
            <div className="card card-p" style={{ textAlign: 'center', padding: 48 }}>
              <div style={{ fontSize: 48 }}>🔍</div>
              <div style={{ fontWeight: 700, marginTop: 16, fontSize: 16 }}>
                Select a listing to verify
              </div>
              <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: 14 }}>
                Click any listing on the left to begin quality verification.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}