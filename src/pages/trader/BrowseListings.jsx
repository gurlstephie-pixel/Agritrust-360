// Agritrust 360/src/pages/trader/BrowseListings.jsx
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { useNotification } from '../../hooks/useNotification.js';
import ListingCard from '../../components/listings/ListingCard.jsx';
import ListingDetailModal from '../../components/listings/ListingDetailModal.jsx';
import ListingFilters from '../../components/listings/ListingFilters.jsx';
import BidModal from '../../components/bidding/BidModal.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';

export default function BrowseListings() {
  const { user, listings: marketplaceListings } = useAuth(); // renamed for clarity
  const { notify } = useNotification();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatus] = useState('all');
  const [detail, setDetail] = useState(null);
  const [bidTarget, setBidTarget] = useState(null);

  // Use only real marketplace listings (empty for new real users)
  const filtered = marketplaceListings.filter(l => {
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      (l.crop_name || l.crop || '').toLowerCase().includes(q) ||
      (l.location || '').toLowerCase().includes(q) ||
      (l.farmer_name || l.farmerName || '').toLowerCase().includes(q);
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handlePlaceBid = (amount) => {
    if (!bidTarget) return;
    // Your placeBid logic here (from useBids or direct supabase insert)
    // Example:
    // placeBid({ listingId: bidTarget.id, traderId: user.id, traderName: user.name, amount });
    notify(`Bid of ₹${amount}/${bidTarget.unit || 'kg'} placed on ${bidTarget.crop_name || bidTarget.crop}!`, 'success');
    setBidTarget(null);
  };

  return (
    <div className="anim-fadeIn">
      <div className="section-header">
        <div>
          <div className="section-title">Browse Produce</div>
          <div className="section-sub">{filtered.length} listing{filtered.length !== 1 ? 's' : ''} available</div>
        </div>
      </div>

      <ListingFilters search={search} onSearch={setSearch} status={statusFilter} onStatus={setStatus} />

      {filtered.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="No listings found"
          description="Try a different search or filter — or check back later for new produce."
        />
      ) : (
        <div className="grid-3">
          {filtered.map(l => {
            // If you have myBid logic, keep it; otherwise simplify
            return (
              <ListingCard
                key={l.id}
                listing={l}
                showBidButton={true}
                onView={() => setDetail(l)}
                onBid={() => setBidTarget(l)}
              />
            );
          })}
        </div>
      )}

      <ListingDetailModal open={!!detail} onClose={() => setDetail(null)} listing={detail} />
      <BidModal open={!!bidTarget} onClose={() => setBidTarget(null)} listing={bidTarget} onPlaceBid={handlePlaceBid} />
    </div>
  );
}