// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "./context/AuthContext.jsx"
import { NotificationProvider } from "./context/NotificationContext.jsx"

// Auth Pages
import LoginPage from "./pages/LoginPage.jsx"
import RegisterPage from "./pages/Register.jsx"

// Layouts
import FarmerLayout from "./components/layout/FarmerLayout.jsx"
import TraderLayout from "./components/layout/TraderLayout.jsx"
import LogisticsLayout from "./components/layout/LogisticsLayout.jsx"

// Farmer Pages
import FarmerDashboard from "./pages/farmer/FarmerDashboard.jsx"
import MyListings from "./pages/farmer/MyListings.jsx"
import AddListing from "./pages/farmer/AddListing.jsx"
import BidsReceived from "./pages/farmer/BidsReceived.jsx"
import FarmerPayments from "./pages/farmer/FarmerPayments.jsx"

// Trader Pages
import TraderDashboard from "./pages/trader/TraderDashboard.jsx"
import BrowseCrops from "./pages/trader/BrowseCrops.jsx"
import TraderBids from "./pages/trader/TraderBids.jsx"
import TraderOrders from "./pages/trader/TraderOrders.jsx"
import TraderPayments from "./pages/trader/TraderPayments.jsx"

// Logistics Pages
import LogisticsDashboard from "./pages/logistics/LogisticsDashboard.jsx"
import AssignedTasks from "./pages/logistics/AssignedTasks.jsx"
import QualityVerify from "./pages/logistics/QualityVerify.jsx"
import EscrowDashboard from "./pages/logistics/EscrowDashboard.jsx"
import LogisticsPayments from "./pages/logistics/LogisticsPayments.jsx"

// AI
import AIDemandForecast from "./pages/ai/AIDemandForecast.jsx"
import AIchatbot from "./pages/ai/AIchatbot.jsx"

// Payments
import PaymentSuccess from "./pages/payments/PaymentSuccess.jsx"
import PaymentFailure from "./pages/payments/PaymentFailure.jsx"

// Auth Guard
import ProtectedRoute from "./components/auth/ProtectedRoute.jsx"

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>

            {/* PUBLIC */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* PAYMENTS */}
            <Route path="/payment-success" element={<PaymentSuccess />} />
            <Route path="/payment-failure" element={<PaymentFailure />} />

            {/* FARMER */}
            <Route
              path="/farmer"
              element={
                <ProtectedRoute role="farmer">
                  <FarmerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<FarmerDashboard />} />
              <Route path="listings" element={<MyListings />} />
              <Route path="listings/add" element={<AddListing />} />
              <Route path="bids" element={<BidsReceived />} />
              <Route path="payments" element={<FarmerPayments />} />
              <Route path="ai-insights" element={<AIDemandForecast />} />
            </Route>

            {/* TRADER */}
            <Route
              path="/trader"
              element={
                <ProtectedRoute role="trader">
                  <TraderLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<TraderDashboard />} />
              <Route path="browse" element={<BrowseCrops />} />
              <Route path="bids" element={<TraderBids />} />
              <Route path="orders" element={<TraderOrders />} />
              <Route path="payments" element={<TraderPayments />} />
              <Route path="ai-insights" element={<AIDemandForecast />} />
            </Route>

            {/* LOGISTICS */}
            <Route
              path="/logistics"
              element={
                <ProtectedRoute role="logistics">
                  <LogisticsLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<LogisticsDashboard />} />
              <Route path="tasks" element={<AssignedTasks />} />
              <Route path="verify" element={<QualityVerify />} />
              <Route path="escrow" element={<EscrowDashboard />} />
              <Route path="payments" element={<LogisticsPayments />} />
              <Route path="ai-insights" element={<AIDemandForecast />} />
            </Route>

            {/* FALLBACK */}
            <Route path="*" element={<Navigate to="/login" replace />} />

          </Routes>

          {/* AI Chatbot */}
          <AIchatbot />
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  )
}
