import { useNavigate } from "react-router-dom"
import { useAuth } from "../../hooks/useAuth.js"
import { formatINR } from "../../lib/utils.js"
import StatCard from "../../components/ui/StatCard.jsx"
import EmptyState from "../../components/ui/EmptyState.jsx"
import Button from "../../components/ui/Button.jsx"

export default function TraderDashboard() {
  const { user, listings, userBids, userTransactions, isLoading: authLoading } = useAuth()
  const navigate = useNavigate()

  const myBids = userBids || []
  const myTxns = userTransactions || []

  // Don't rely on bids.status to say "leading/outbid" because DB statuses are usually
  // pending/accepted/rejected. Instead derive it from listing.current_bid (best known price).
  const numEq = (a, b, eps = 0.01) => Math.abs(Number(a || 0) - Number(b || 0)) <= eps
  const bestPriceForBid = (b) => {
    const l = b?.listings
    const cur = Number(l?.current_bid || 0)
    const base = Number(l?.price_per_kg || 0)
    return cur > 0 ? cur : base
  }
  const derivedBidStatus = (b) => {
    const raw = String(b?.status || 'pending').toLowerCase()
    if (raw === 'accepted' || raw === 'rejected' || raw === 'withdrawn') return raw
    const myAmt = Number(b?.amount || b?.bid_amount || 0)
    const best = bestPriceForBid(b)
    if (!best || best <= 0 || !myAmt) return 'pending'
    return numEq(myAmt, best) || myAmt > best ? 'leading' : 'outbid'
  }

  const activeBids = myBids.filter(b => ["pending", "leading", "outbid", "accepted"].includes(derivedBidStatus(b)))
  const leadingBids = myBids.filter(b => derivedBidStatus(b) === "leading")
  const ordersWon = myTxns.length
  const liveListings = (listings || [])
    .filter(l => {
      const st = String(l.status || "").toLowerCase()
      const bids = Number(l.bid_count || 0)
      const cur = Number(l.current_bid || 0)
      return st === "bidding" || bids > 0 || cur > 0
    })
    .slice(0, 3)

  if (authLoading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, color: "var(--muted)" }}>
        Loading your dashboard...
      </div>
    )
  }

  const bidBadge = (bid) => {
    const status = derivedBidStatus(bid)
    if (status === "leading" || status === "accepted") return { cls: "badge-green", label: status === "leading" ? "Leading" : "Accepted" }
    if (status === "outbid" || status === "rejected") return { cls: "badge-red", label: status === "outbid" ? "Outbid" : "Rejected" }
    return { cls: "badge-amber", label: "Pending" }
  }

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom: 28 }}>
        <h2 style={{ fontFamily: "'Syne',sans-serif", fontSize: 24, fontWeight: 800, color: "var(--dark)" }}>
          Hello, {user?.name?.split(" ")[0] || "Trader"}!
        </h2>
        <p style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
          {leadingBids.length > 0
            ? `You have ${leadingBids.length} leading bid${leadingBids.length !== 1 ? "s" : ""}.`
            : "You currently have no leading bids."}
        </p>
      </div>

      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard icon="Bids" label="Active Bids" value={activeBids.length} color="var(--primary)" />
        <StatCard icon="Lead" label="Leading Bids" value={leadingBids.length} color="var(--secondary)" />
        <StatCard icon="Live" label="Live Auctions" value={liveListings.length} color="var(--accent)" />
        <StatCard icon="Orders" label="Orders Won" value={ordersWon} color="var(--info)" />
      </div>

      <div className="grid-2">
        <div className="card card-p">
          <div className="section-header">
            <div className="section-title" style={{ fontSize: 16 }}>Live Auctions</div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/trader/browse")}>Browse All</Button>
          </div>

          {liveListings.length === 0 ? (
            <EmptyState
              icon="Live"
              title="No live auctions right now"
              description="Check back soon or browse all available listings."
            />
          ) : (
            liveListings.map(l => (
              <div
                key={l.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 0",
                  borderBottom: "1px solid var(--border)",
                  cursor: "pointer",
                }}
                onClick={() => navigate("/trader/browse")}
              >
                <img
                  src={l.image_url || "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=80"}
                  alt={l.crop || "Crop"}
                  style={{ width: 46, height: 46, borderRadius: 10, objectFit: "cover", flexShrink: 0 }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{l.crop || "Crop"}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                    {l.farmer_name || "Farmer"} - {l.quantity_kg || 0} kg
                  </div>
                  <span style={{ fontSize: 11, color: "#e05a2b", fontWeight: 600 }}>
                    {l.bid_count || 0} bidders
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "var(--primary)", fontSize: 16 }}>
                    {formatINR(l.current_bid || l.price_per_kg || 0)}/kg
                  </div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>current bid</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card card-p">
          <div className="section-header">
            <div className="section-title" style={{ fontSize: 16 }}>My Recent Bids</div>
            <Button variant="ghost" size="sm" onClick={() => navigate("/trader/bids")}>View All</Button>
          </div>

          {myBids.length === 0 ? (
            <EmptyState
              icon="Bids"
              title="No bids placed yet"
              description="Browse live auctions and place your first bid."
            />
          ) : (
            myBids.slice(0, 5).map(b => {
              const badge = bidBadge(b)
              const cropName = b.listings?.crop || b.crop || b.listing_crop || "—"
              return (
                <div
                  key={b.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 0",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{cropName}</div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                      Bid: {formatINR(b.amount || b.bid_amount || 0)}/kg
                    </div>
                  </div>
                  <span className={`badge ${badge.cls}`} style={{ fontSize: 11 }}>
                    {badge.label}
                  </span>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
