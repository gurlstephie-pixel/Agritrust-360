import { useEffect, useState, useCallback } from "react"
import { useAuth } from "../../hooks/useAuth.js"
import { supabase } from "../../lib/supabase.js"
import { formatINR, formatDate } from "../../lib/utils.js"
import EmptyState from "../../components/ui/EmptyState.jsx"
import { useNotification } from "../../context/NotificationContext.jsx"

const MOCK_BIDS = [
  {
    id: "b1",
    listing_id: "mock-1",
    crop: "Organic Tomatoes",
    trader_name: "Arjun Mehta",
    bid_amount: 58,
    status: "pending",
    created_at: new Date().toISOString(),
  },
]

const STATUS_STYLE = {
  pending: { bg: "#fef3c7", color: "#d97706", label: "Pending" },
  accepted: { bg: "#dcfce7", color: "#16a34a", label: "Accepted" },
  rejected: { bg: "#fee2e2", color: "#dc2626", label: "Rejected" },
}

function normalizeStatus(status) {
  const s = String(status || "").trim().toLowerCase()
  if (s === "accepted" || s === "rejected" || s === "pending") return s
  return "pending"
}

function isMissingColumnError(error) {
  const msg = String(error?.message || "").toLowerCase()
  return error?.code === "42703" || error?.code === "PGRST204" || msg.includes("does not exist") || msg.includes("schema cache")
}

function isRlsOrPermissionError(error) {
  const msg = String(error?.message || "").toLowerCase()
  return error?.code === "42501" || msg.includes("row level security") || msg.includes("permission denied") || msg.includes("not authorized")
}

function formatSbError(error) {
  if (!error) return ""
  const parts = []
  if (error.code) parts.push(`code=${error.code}`)
  if (error.message) parts.push(error.message)
  if (error.hint) parts.push(`hint=${error.hint}`)
  if (error.details) parts.push(`details=${error.details}`)
  return parts.filter(Boolean).join(" | ")
}

function getMissingColumnName(error) {
  const text = String(error?.message || "")
  const schemaMatch = text.match(/'([a-zA-Z0-9_]+)'\s+column/i)
  if (schemaMatch?.[1]) return schemaMatch[1]
  const pgMatch = text.match(/column\s+["']?(?:transactions\.)?([a-zA-Z0-9_]+)["']?\s+does not exist/i)
  return pgMatch?.[1] || null
}

const buttonBase = {
  padding: "8px 16px",
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  transition: "all 0.2s ease",
  border: "none",
  minWidth: 90,
}

const acceptStyle = {
  ...buttonBase,
  backgroundColor: "#16a34a",
  color: "white",
}

const rejectStyle = {
  ...buttonBase,
  backgroundColor: "#dc2626",
  color: "white",
}

const disabledStyle = {
  opacity: 0.6,
  cursor: "not-allowed",
}

export default function BidsReceived() {
  const { user, isDemoUser } = useAuth()
  const { notify } = useNotification()

  const [bids, setBids] = useState([])
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(null)

  const fetchBids = useCallback(async () => {
    if (!user?.id) return

    try {
      setLoading(true)
      const uid = user.supabaseId || user.id

      const { data, error } = await supabase
        .from("bids")
        .select(`
          id,
          listing_id,
          trader_id,
          trader_name,
          bid_amount,
          status,
          created_at,
          listings!inner (
            id,
            crop,
            quantity_kg,
            price_per_kg,
            farmer_id
          ),
          trader:profiles (
            name
          )
        `)
        .eq("listings.farmer_id", uid)
        .order("created_at", { ascending: false })

      if (error) throw error

      const enriched = (data || []).map((b) => ({
        ...b,
        status: normalizeStatus(b.status),
        crop: b.listings?.crop || "Produce",
        quantity_kg: b.listings?.quantity_kg || 0,
        price_per_kg: b.listings?.price_per_kg || 0,
        trader_name:
          b.trader_name ||
          (Array.isArray(b.trader) ? b.trader[0]?.name : b.trader?.name) ||
          "Unknown Trader",
      }))

      setBids(enriched)
    } catch (err) {
      console.error("Fetch bids error:", err)
      notify("Failed to load received bids.", "error")
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.supabaseId, notify])

  useEffect(() => {
    if (isDemoUser) {
      setBids(MOCK_BIDS)
      setLoading(false)
      return
    }

    fetchBids()
    const timer = setInterval(fetchBids, 8000)
    window.addEventListener("focus", fetchBids)
    return () => {
      clearInterval(timer)
      window.removeEventListener("focus", fetchBids)
    }
  }, [isDemoUser, fetchBids])

  const handleAccept = async (bid) => {
    if (acting) return
    setActing(bid.id)

    // Optimistic UI update immediately
    setBids((prev) =>
      prev.map((item) => {
        if (item.id === bid.id) return { ...item, status: "accepted" }
        if (item.listing_id === bid.listing_id && normalizeStatus(item.status) === "pending") {
          return { ...item, status: "rejected" }
        }
        return item
      })
    )

    try {
      if (!isDemoUser) {
        const { error: bidError } = await supabase
          .from("bids")
          .update({ status: "accepted" })
          .eq("id", bid.id)

        if (bidError) {
          if (isRlsOrPermissionError(bidError)) {
            throw new Error("Supabase RLS blocked this update. Add a policy so farmers can update bid status on their own listings.")
          }
          throw bidError
        }

        await supabase
          .from("bids")
          .update({ status: "rejected" })
          .eq("listing_id", bid.listing_id)
          .neq("id", bid.id)
          .eq("status", "pending")

        let txPayload = {
          listing_id: bid.listing_id,
          farmer_id: user.supabaseId || user.id,
          trader_id: bid.trader_id,
          crop: bid.crop,
          farmer_name: user?.name || null,
          trader_name: bid.trader_name || null,
          quantity_kg: bid.quantity_kg,
          agreed_price_per_kg: bid.bid_amount,
          total_amount: bid.quantity_kg * bid.bid_amount,
          status: "pending",
          escrow_status: "pending",
          farmer_pct: 90,
          logistics_pct: 5,
          platform_pct: 5,
        }
        let txError = null
        let attempts = 0

        while (attempts < 8) {
          const insertRes = await supabase.from("transactions").insert(txPayload)
          txError = insertRes.error || null
          if (!txError) break

          if (!isMissingColumnError(txError)) break
          const missing = getMissingColumnName(txError)
          if (!missing || !(missing in txPayload)) break

          delete txPayload[missing]
          attempts += 1
        }

        // Keep bid accepted even if transaction insert has an issue
        if (txError) {
          console.error("Transaction creation warning:", txError)
          if (isRlsOrPermissionError(txError)) {
            notify("Bid accepted, but transaction insert was blocked by Supabase RLS. Add a transactions INSERT policy for farmers.", "warning")
          } else {
            notify(`Bid accepted, but transaction creation failed: ${formatSbError(txError)}`, "warning")
          }
        }
      }

      await fetchBids()
      notify(`Bid from ${bid.trader_name} accepted!`, "success")
    } catch (err) {
      console.error("Accept failed:", err)
      // Re-sync with server if optimistic update was wrong
      await fetchBids()
      notify(err.message || "Failed to accept bid", "error")
    } finally {
      setActing(null)
    }
  }

  const handleReject = async (bid) => {
    if (acting) return
    setActing(bid.id)

    // Optimistic UI update immediately
    setBids((prev) =>
      prev.map((item) =>
        item.id === bid.id ? { ...item, status: "rejected" } : item
      )
    )

    try {
      if (!isDemoUser) {
        const { error } = await supabase
          .from("bids")
          .update({ status: "rejected" })
          .eq("id", bid.id)

        if (error) {
          if (isRlsOrPermissionError(error)) {
            throw new Error("Supabase RLS blocked this update. Add a policy so farmers can update bid status on their own listings.")
          }
          throw error
        }
      }

      await fetchBids()
      notify("Bid rejected", "info")
    } catch (err) {
      console.error(err)
      await fetchBids()
      notify("Failed to reject bid", "error")
    } finally {
      setActing(null)
    }
  }

  if (loading) return <div style={{ textAlign: "center", padding: 40 }}>Loading bids...</div>

  if (bids.length === 0) {
    return (
      <EmptyState
        icon="Bids"
        title="No bids yet"
        description="When traders bid on your listings, they will appear here."
      />
    )
  }

  return (
    <div style={{ maxWidth: 850, margin: "0 auto", padding: "20px 16px" }}>
      <h2 style={{ marginBottom: 24, fontSize: 24 }}>Bids Received</h2>

      {bids.map((b) => {
        const currentStatus = normalizeStatus(b.status)
        const st = STATUS_STYLE[currentStatus] || STATUS_STYLE.pending
        const isBusy = acting === b.id
        const isPending = currentStatus === "pending"

        return (
          <div
            key={b.id}
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: 16,
              marginBottom: 16,
              background: "#ffffff",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>
                  {b.crop}
                </div>
                <div style={{ fontSize: 14, color: "#4b5563" }}>
                  Trader: <strong>{b.trader_name}</strong> | {formatDate(b.created_at)}
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#1f2937" }}>
                  {formatINR(b.bid_amount)}/kg
                </div>
                <div
                  style={{
                    background: st.bg,
                    color: st.color,
                    padding: "4px 12px",
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 500,
                    marginTop: 6,
                    display: "inline-block",
                  }}
                >
                  {st.label}
                </div>
              </div>
            </div>

            {isPending && (
              <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 8 }}>
                <button
                  onClick={() => handleAccept(b)}
                  disabled={isBusy}
                  style={{ ...acceptStyle, ...(isBusy ? disabledStyle : {}) }}
                >
                  {isBusy ? "Processing..." : "Accept"}
                </button>

                <button
                  onClick={() => handleReject(b)}
                  disabled={isBusy}
                  style={{ ...rejectStyle, ...(isBusy ? disabledStyle : {}) }}
                >
                  {isBusy ? "Processing..." : "Reject"}
                </button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
