// src/pages/farmer/MyListings.jsx
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../hooks/useAuth";
import ListingDetailModal from "../../components/listings/ListingDetailModal.jsx";

const STATUS_STYLE = {
  active: { label: "Active", bg: "#dcfce7", color: "#166534" },
  pending: { label: "Pending", bg: "#fef3c7", color: "#d97706" },
  sold: { label: "Sold", bg: "#e0e7ff", color: "#3730a3" },
  closed: { label: "Closed", bg: "#fee2e2", color: "#991b1b" },
  cancelled: { label: "Cancelled", bg: "#f3f4f6", color: "#4b5563" },
  expired: { label: "Expired", bg: "#f3f4f6", color: "#4b5563" },
};

export default function MyListings() {
  const { user, userListings, listings: authListings, isDemoUser, isLoading } = useAuth();

  const [listings, setListings] = useState([]);
  const [error, setError] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);

  useEffect(() => {
    if (isLoading) return;

    if (isDemoUser) {
      setListings((userListings && userListings.length > 0) ? userListings : (authListings || []));
      setError(null);
      return;
    }

    if (!user?.id) {
      setError("Please sign in.");
      return;
    }

    let cancelled = false

    async function fetchListings() {
      try {
        const result = await supabase
          .from("listings")
          .select("*")
          .eq("farmer_id", user.id)
          .order("created_at", { ascending: false });

        if (result.error) throw result.error;

        const baseListings = result.data || [];
        const listingIds = baseListings.map((l) => l.id).filter(Boolean);

        let bidRows = [];
        if (listingIds.length > 0) {
          const bidResult = await supabase
            .from("bids")
            .select("listing_id,bid_amount")
            .in("listing_id", listingIds);
          bidRows = bidResult.data || [];
        }

        const bidStats = bidRows.reduce((acc, row) => {
          const key = row.listing_id;
          if (!acc[key]) acc[key] = { count: 0, max: 0 };
          acc[key].count += 1;
          const amount = Number(row.bid_amount || 0);
          if (amount > acc[key].max) acc[key].max = amount;
          return acc;
        }, {});

        const normalized = baseListings.map((l) => ({
          ...l,
          farmer_name: l.farmer_name || user?.name || "Unknown Farmer",
          bid_count: bidStats[l.id]?.count ?? Number(l.bid_count || 0),
          current_bid: Math.max(
            Number(l.current_bid || 0),
            Number(bidStats[l.id]?.max || 0)
          ),
        }));

        if (!cancelled) {
          setListings(normalized);
          setError(null);
        }
      } catch (err) {
        console.error("MyListings fetch error:", err);
        if (!cancelled) setError("Failed to load listings.");
      }
    }

    fetchListings();
    const timer = setInterval(fetchListings, 8000)
    window.addEventListener("focus", fetchListings)

    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener("focus", fetchListings)
    }
  }, [user?.id, user?.name, isDemoUser, isLoading, authListings, userListings]);

  if (isLoading) return <div style={{ padding: 40 }}>Loading...</div>;
  if (error) return <div style={{ padding: 40 }}>{error}</div>;

  if (!listings.length) {
    return (
      <div style={{ padding: 40 }}>
        <h2>No listings found</h2>
      </div>
    );
  }

  return (
    <div style={{ padding: "32px" }}>
      <h2 style={{ marginBottom: "20px" }}>My Listings</h2>

      <div
        style={{
          display: "grid",
          gap: "20px",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
        }}
      >
        {listings.map((listing) => {
          const status = STATUS_STYLE[listing.status] || STATUS_STYLE.active;

          return (
            <div
              key={listing.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: "16px",
                overflow: "hidden",
                background: "#fff",
                boxShadow: "0 6px 16px rgba(0,0,0,0.06)",
              }}
            >
              <img
                src={listing.image_url || "https://via.placeholder.com/400?text=No+Image"}
                onError={(e) => {
                  e.target.src = "https://via.placeholder.com/400?text=No+Image";
                }}
                alt={listing.crop || "Listing image"}
                style={{ width: "100%", height: "190px", objectFit: "cover" }}
              />

              <div style={{ padding: "14px 16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 18 }}>{listing.crop}</h3>
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      background: status.bg,
                      color: status.color,
                    }}
                  >
                    {status.label}
                  </span>
                </div>

                <p style={{ margin: "8px 0 4px", color: "#374151" }}>
                  {listing.quantity_kg || 0} kg
                </p>
                <p style={{ margin: "0 0 6px", fontWeight: 700 }}>
                  INR {listing.price_per_kg}/kg
                </p>
                <p style={{ margin: "0 0 12px", color: "#6b7280", fontSize: 13 }}>
                  Bids: {listing.bid_count || 0}
                </p>

                <button
                  onClick={() => setSelectedListing(listing)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "10px",
                    border: "none",
                    background: "#166534",
                    color: "#fff",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  View Details
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedListing && (
        <ListingDetailModal
          open={true}
          listing={selectedListing}
          onClose={() => setSelectedListing(null)}
        />
      )}
    </div>
  );
}
