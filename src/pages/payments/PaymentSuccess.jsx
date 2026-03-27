import { useEffect } from "react"
import { useNavigate } from "react-router-dom"

export default function PaymentSuccess() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/trader/payments", { replace: true })
    }, 2500)
    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div style={{ padding: 40, maxWidth: 720, margin: "0 auto" }}>
      <h2>Payment Successful</h2>
      <p style={{ color: "#4b5563", marginBottom: 16 }}>
        Your deposit has been received. Redirecting to Payments...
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
        Open Payments
      </button>
    </div>
  )
}
