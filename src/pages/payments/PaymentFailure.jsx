import { useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"

export default function PaymentFailure() {
  const navigate = useNavigate()
  const { search } = useLocation()

  const params = new URLSearchParams(search)
  const reason = params.get("reason")
  const isCancel = reason && reason.toLowerCase() === "cancelled"

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/trader/payments", { replace: true })
    }, 3000)

    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div style={{ padding: 40, maxWidth: 720, margin: "0 auto" }}>
      <h2>{isCancel ? "Payment Cancelled" : "Payment Failed"}</h2>

      <p style={{ color: "#4b5563", marginBottom: 16 }}>
        {isCancel
          ? "You cancelled the transaction. You can retry the deposit payment."
          : "The transaction failed. Please try again."}
      </p>

      <button
        onClick={() => navigate("/trader/payments")}
        style={{
          padding: "10px 16px",
          borderRadius: 8,
          border: "none",
          background: "#1a4d2e",
          color: "#fff",
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        Go to Pay Deposit
      </button>
    </div>
  )
}