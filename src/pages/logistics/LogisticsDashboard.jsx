import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../../hooks/useAuth.js"
import { supabase } from "../../lib/supabase.js"
import { formatINR } from "../../lib/utils.js"

const MOCK_TASKS = [
  { id: "t1", crop: "Organic Tomatoes", farmerName: "Rajan Patel", traderName: "Arjun Mehta", location: "Nashik", status: "assigned" },
  { id: "t2", crop: "Basmati Rice", farmerName: "Rajan Patel", traderName: "Sneha Gupta", location: "Pune", status: "in_transit" },
]

export default function LogisticsDashboard() {
  const { user, isDemoUser } = useAuth()
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isDemoUser) {
      setTasks(MOCK_TASKS)
      setLoading(false)
      return
    }

    const uid = user?.supabaseId || user?.id
    if (!uid) return

    let cancelled = false
    const load = async () => {
      setLoading(true)
      const { data } = await supabase
        .from("transactions")
        .select("*")
        .or(`logistics_id.eq.${uid},and(logistics_id.is.null,escrow_status.eq.payment_held)`)
        .order("created_at", { ascending: false })

      if (!cancelled) {
        setTasks(data || [])
        setLoading(false)
      }
    }

    load()
    const timer = setInterval(load, 10000)
    window.addEventListener("focus", load)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener("focus", load)
    }
  }, [user?.id, user?.supabaseId, isDemoUser])

  const commission = tasks
    .filter(t => t.escrow_status === "released")
    .reduce((sum, t) => sum + Number(t.logistics_share || 0), 0)

  const activeTasks = tasks.filter(t =>
    ["assigned", "in_transit", "logistics_assigned", "payment_held", "pending"].includes(
      String(t.status || t.escrow_status || "").toLowerCase()
    )
  )

  const completedCount = tasks.filter(t =>
    ["settled", "completed", "delivered", "released", "refunded"].includes(
      String(t.status || t.escrow_status || "").toLowerCase()
    )
  ).length

  return (
    <div className="anim-fadeIn">
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 26, fontWeight: 900, color: "#111" }}>
          Logistics Dashboard
        </div>
        <div style={{ color: "#6b7280", fontSize: 14, marginTop: 4 }}>
          Monitor escrow tasks and commissions
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 28 }}>
        {[
          { icon: "Tasks", label: "Assigned Tasks", value: tasks.length, color: "#7c3aed", path: "tasks" },
          { icon: "Active", label: "Active Pickups", value: activeTasks.length, color: "#f4a025", path: "tasks" },
          { icon: "Done", label: "Completed", value: completedCount, color: "#16a34a", path: "tasks" },
          { icon: "INR", label: "Commission", value: formatINR(commission), color: "#2980b9", path: "payments" },
        ].map(stat => (
          <div
            key={stat.label}
            onClick={() => navigate(`/logistics/${stat.path}`)}
            style={{ background: "#fff", borderRadius: 16, padding: "20px 22px", border: "1px solid #e5e7eb", cursor: "pointer" }}
          >
            <div style={{ fontSize: 12, marginBottom: 8, color: "#6b7280" }}>{stat.icon}</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 900, fontSize: 26, color: stat.color }}>{stat.value}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginTop: 4 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", borderRadius: 16, overflow: "hidden", border: "1px solid #e5e7eb" }}>
        <div style={{ padding: "16px 22px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #f3f4f6" }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>Active Tasks</div>
          <button onClick={() => navigate("/logistics/tasks")} style={{ fontSize: 13, color: "#7c3aed", fontWeight: 700, border: "none", background: "transparent", cursor: "pointer" }}>
            View All
          </button>
        </div>

        {loading ? (
          <div style={{ padding: 32, textAlign: "center", color: "#9ca3af" }}>Loading...</div>
        ) : activeTasks.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "#9ca3af" }}>No active tasks right now</div>
        ) : (
          activeTasks.map(task => {
            const escrowHeld = task.escrow_status === "payment_held"
            return (
              <div key={task.id} style={{ padding: "14px 22px", borderBottom: "1px solid #f9fafb", display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{task.crop || task.listing_crop || "Produce"}</div>
                  <div style={{ fontSize: 12, color: "#9ca3af" }}>
                    {(task.farmer_name || "Farmer")} - {(task.trader_name || "Trader")} - {(task.location || "NA")}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 12,
                    padding: "4px 12px",
                    borderRadius: 99,
                    fontWeight: 700,
                    background: escrowHeld ? "rgba(244,160,37,0.12)" : "rgba(124,58,237,0.10)",
                    color: escrowHeld ? "#f4a025" : "#7c3aed",
                  }}
                >
                  {escrowHeld ? "Escrow Held" : "Assigned"}
                </span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
