import { useEffect, useState } from "react"
import { useAuth } from "../../hooks/useAuth.js"
import { supabase } from "../../lib/supabase.js"
import { formatINR } from "../../lib/utils.js"
import EmptyState from "../../components/ui/EmptyState.jsx"

export default function TraderPayments() {

  const { user, isDemoUser, userTransactions } = useAuth()

  const [dbTxns, setDbTxns] = useState(null)
  const [loading, setLoading] = useState(false)
  const [payLoading, setPayLoading] = useState(false)
  const backendBase = (import.meta.env.VITE_BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "")

  useEffect(() => {
    if (isDemoUser || !supabase || !user?.id) return

    setLoading(true)

    supabase
      .from("transactions")
      .select("*")
      .eq("trader_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setDbTxns(data || [])
        setLoading(false)
      })
      .catch(() => {
        setDbTxns([])
        setLoading(false)
      })
  }, [user?.id, isDemoUser])

  const txns = isDemoUser ? userTransactions : (dbTxns ?? [])

  const totalValue = txns.reduce(
    (s, t) => s + (t.amount || t.total_amount || 0),
    0
  )

  const totalDeposit = totalValue * 0.1

  /* ================= PAYU PAYMENT ================= */

  const startPayment = async (amount) => {

    try {

      setPayLoading(true)

      const payload = {
        amount: amount * 0.1,
        firstname: user?.name || "Trader",
        email: user?.email || "test@test.com",
        phone: "9999999999",
        return_base_url: window.location.origin,
      }

      const usedBase = backendBase
      const res = await fetch(`${usedBase}/create-payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      })

      if (!res.ok) {
        throw new Error(`Payment server error (${res.status}) from ${usedBase}.`)
      }

      const data = await res.json()
      if (!data?.payu_url) {
        throw new Error("Invalid payment response from backend")
      }

      const form = document.createElement("form")
      form.method = "POST"
      form.action = data.payu_url

      Object.keys(data).forEach(key => {

        if (key === "payu_url") return

        const input = document.createElement("input")
        input.type = "hidden"
        input.name = key
        input.value = data[key]

        form.appendChild(input)
      })

      document.body.appendChild(form)

      form.submit()

    } catch (err) {

      console.error("Payment error:", err)
      alert(err.message || "Payment failed. Try again.")

    } finally {

      setPayLoading(false)

    }
  }

  /* ================= STATUS MAP ================= */

  const statusMap = {
    settled: { label: "✅ Settled", cls: "badge-green" },
    in_transit: { label: "🚛 In Transit", cls: "badge-amber" },
    logistics_assigned: { label: "📋 Assigned", cls: "badge-blue" },
    pending: { label: "⏳ Pending", cls: "badge-grey" }
  }

  const pctMap = {
    settled: 100,
    in_transit: 70,
    logistics_assigned: 40,
    pending: 10
  }

  if (loading)
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 300,
          color: "var(--muted)"
        }}
      >
        Loading payments...
      </div>
    )

  return (
    <div className="anim-fadeIn">

      <div style={{ marginBottom: 28 }}>
        <h2
          style={{
            fontFamily: "'Syne',sans-serif",
            fontSize: 24,
            fontWeight: 800,
            color: "var(--dark)"
          }}
        >
          Payments
        </h2>

        <p
          style={{
            color: "var(--muted)",
            fontSize: 14,
            marginTop: 4
          }}
        >
          Deposits paid & outstanding balances
        </p>
      </div>

      {/* Banner */}

      <div
        style={{
          background: "linear-gradient(135deg,#1a4d2e,#2d7a4f)",
          borderRadius: 20,
          padding: "28px 32px",
          marginBottom: 20,
          color: "#fff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}
      >

        <div>
          <div style={{ fontSize: 13, opacity: 0.7 }}>
            Total Order Value
          </div>

          <div
            style={{
              fontFamily: "'Syne',sans-serif",
              fontSize: 38,
              fontWeight: 800
            }}
          >
            {formatINR(totalValue)}
          </div>
        </div>

        {txns.length > 0 && (
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, opacity: 0.65 }}>
              Deposits Paid
            </div>

            <div
              style={{
                fontFamily: "'Syne',sans-serif",
                fontSize: 28,
                fontWeight: 800,
                color: "#f4a025"
              }}
            >
              {formatINR(totalDeposit)}
            </div>
          </div>
        )}

      </div>

      {/* Empty state */}

      {txns.length === 0 ? (

        <div className="card card-p">
          <EmptyState
            icon="💳"
            title="No payments yet"
            description="Your payment history will appear here once you win a bid and confirm an order."
          />
        </div>

      ) : (

        <div className="card" style={{ overflow: "hidden" }}>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1.5fr 1fr 1fr 1fr 140px",
              gap: 12,
              padding: "12px 20px",
              background: "var(--light)",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: "var(--muted)"
            }}
          >
            <span>TXN ID</span>
            <span>Crop</span>
            <span>You Pay</span>
            <span>Deposit</span>
            <span>Status</span>
            <span>Action</span>
          </div>

          {txns.map((t, i) => {

            const amount = t.amount || t.total_amount || 0
            const st = statusMap[t.status] || {
              label: t.status,
              cls: "badge-grey"
            }

            return (

              <div
                key={t.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1.5fr 1fr 1fr 1fr 140px",
                  gap: 12,
                  padding: "16px 20px",
                  borderTop: "1px solid var(--border)",
                  alignItems: "center"
                }}
              >

                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 12,
                    color: "var(--muted)"
                  }}
                >
                  TXN-{String(i + 1).padStart(4, "0")}
                </span>

                <span style={{ fontWeight: 600 }}>
                  {t.crop || "Produce"}
                </span>

                <span style={{ fontWeight: 700 }}>
                  {formatINR(amount)}
                </span>

                <span style={{ color: "#f4a025", fontWeight: 700 }}>
                  {formatINR(amount * 0.1)}
                </span>

                <span className={`badge ${st.cls}`}>
                  {st.label}
                </span>

                <button
                  disabled={payLoading}
                  onClick={() => startPayment(amount)}
                  style={{
                    padding: "8px 12px",
                    background: "#1a4d2e",
                    color: "#fff",
                    border: "none",
                    borderRadius: 8,
                    cursor: "pointer"
                  }}
                >
                  {payLoading ? "Processing..." : "Pay Deposit"}
                </button>

              </div>

            )
          })}

        </div>

      )}

    </div>
  )
}
