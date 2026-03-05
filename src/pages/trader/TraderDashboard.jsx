// Agritrust 360/src/pages/trader/TraderDashboard.jsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { formatINR } from '../../lib/utils.js';
import StatCard from '../../components/ui/StatCard.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Button from '../../components/ui/Button.jsx';

export default function TraderDashboard() {
  const { user, isDemoUser, listings, userBids, userTransactions, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  // No need for local dbBids/dbTxns anymore — useAuth already handles real vs demo
  const myBids = userBids || [];
  const myTxns = userTransactions || [];

  // Stats
  const activeBids  = myBids.filter(b => ['active', 'leading', 'outbid'].includes(b.status));
  const leadingBids = myBids.filter(b => b.status === 'leading');
  const ordersWon   = myTxns.length;

  // Live auctions — from shared marketplace listings (real for everyone)
  const liveListings = listings.filter(l => l.status === 'bidding').slice(0, 3);

  if (authLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: 'var(--muted)' }}>
        Loading your dashboard...
      </div>
    );
  }

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800, color: 'var(--dark)' }}>
          Hello, {user?.name?.split(' ')[0] || 'Trader'}! 📊
        </h2>
        <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 4 }}>
          {leadingBids.length > 0
            ? `You have ${leadingBids.length} leading bid${leadingBids.length !== 1 ? 's' : ''}. Keep it up!`
            : `You have 0 leading bids. Don't miss the live auctions!`}
        </p>
      </div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard icon="🔨" label="Active Bids"   value={activeBids.length}  color="var(--primary)"   />
        <StatCard icon="🥇" label="Leading Bids"  value={leadingBids.length} color="var(--secondary)" />
        <StatCard icon="🔴" label="Live Auctions" value={liveListings.length} color="var(--accent)"    />
        <StatCard icon="📦" label="Orders Won"    value={ordersWon}           color="var(--info)"      />
      </div>

      <div className="grid-2">
        {/* Live auctions panel */}
        <div className="card card-p">
          <div className="section-header">
            <div className="section-title" style={{ fontSize: 16 }}>🔴 Live Auctions</div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/trader/browse')}>Browse All</Button>
          </div>

          {liveListings.length === 0 ? (
            <EmptyState
              icon="🔴"
              title="No live auctions right now"
              description="Check back soon or browse all available listings."
            />
          ) : (
            liveListings.map(l => (
              <div
                key={l.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 0',
                  borderBottom: '1px solid var(--border)',
                  cursor: 'pointer',
                }}
                onClick={() => navigate('/trader/browse')}
              >
                <img
                  src={l.image || 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80'}
                  alt={l.crop_name || l.crop}
                  style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                  onError={e => (e.target.src = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80')}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{l.crop_name || l.crop}</div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                    {l.farmer_name || l.farmerName} · {l.quantity_kg || l.quantity} kg
                  </div>
                  <span style={{ fontSize: 11, color: '#e05a2b', fontWeight: 600 }}>
                    🔴 {l.bid_count || l.bidCount || 0} bidders
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, color: 'var(--primary)', fontSize: 16 }}>
                    {formatINR(l.current_bid || l.currentBid || l.price_per_kg || l.pricePerUnit)}/kg
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>current bid</div>
                </div>
              </div>
            ))
          )}

          <div style={{ marginTop: 16 }}>
            <Button variant="primary" size="sm" onClick={() => navigate('/trader/browse')}>
              Browse & Place Bids →
            </Button>
          </div>
        </div>

        {/* My recent bids panel */}
        <div className="card card-p">
          <div className="section-header">
            <div className="section-title" style={{ fontSize: 16 }}>My Recent Bids</div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/trader/bids')}>View All</Button>
          </div>

          {myBids.length === 0 ? (
            <EmptyState
              icon="🔨"
              title="No bids placed yet"
              description="Browse live auctions and place your first bid to start trading."
            />
          ) : (
            myBids.slice(0, 5).map(b => {
              const cropName = b.listings?.crop || b.crop || b.listing_crop || '—';
              const isLeading = b.status === 'leading';
              const isOutbid = b.status === 'outbid';
              return (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: isLeading ? 'rgba(26,107,60,0.10)' : isOutbid ? 'rgba(220,38,38,0.08)' : 'rgba(244,160,37,0.10)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 18,
                      flexShrink: 0,
                    }}
                  >
                    {isLeading ? '🥇' : isOutbid ? '⬇️' : '🔨'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{cropName}</div>
                    <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                      Bid: {formatINR(b.amount)}/kg
                    </div>
                  </div>
                  <span className={`badge ${isLeading ? 'badge-green' : isOutbid ? 'badge-red' : 'badge-amber'}`} style={{ fontSize: 11 }}>
                    {isLeading ? '🥇 Leading' : isOutbid ? '⬇ Outbid' : 'Active'}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}