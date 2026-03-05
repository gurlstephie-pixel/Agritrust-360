// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'

// Auth Pages
import Login from './pages/LoginPage.jsx'
import Register from './pages/Register.jsx'

// Layouts
import FarmerLayout from "./components/layout/FarmerLayout.jsx"
import TraderLayout from "./components/layout/TraderLayout.jsx"
import MediatorLayout from "./components/layout/MediatorLayout.jsx"

// Farmer pages
import FarmerDashboard from './pages/farmer/FarmerDashboard.jsx'
import MyListings from './pages/farmer/MyListings.jsx'
import AddListing from './pages/farmer/AddListing.jsx'
import BidsReceived from './pages/farmer/BidsReceived.jsx'
import FarmerPayments from './pages/farmer/FarmerPayments.jsx'

// Trader pages
import TraderDashboard from './pages/trader/TraderDashboard.jsx'
import BrowseCrops from './pages/trader/BrowseCrops.jsx'
import TraderBids from './pages/trader/MyBids.jsx'
import TraderOrders from './pages/trader/MyOrders.jsx'
import TraderPayments from './pages/trader/TraderPayments.jsx'

// Mediator pages
import MediatorDashboard from './pages/mediator/MediatorDashboard.jsx'
import AssignedTasks from './pages/mediator/AssignedTasks.jsx'
import MediatorVerify from './pages/mediator/MediatorVerify.jsx'
import MediatorPayments from './pages/mediator/MediatorPayments.jsx'
import EscrowDashboard from './pages/mediator/EscrowDashboard.jsx'

// Stripe pages
import StripeSuccess from './pages/stripe/StripeSuccess.jsx'
import { StripeRefresh } from './pages/stripe/StripePages.jsx'

// AI pages
import AIDemandForecast from './pages/ai/AIDemandForecast.jsx'
import AIchatbot from './pages/ai/AIchatbot.jsx'

// Route Guard
import ProtectedRoute from './components/auth/ProtectedRoute.jsx'

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>

            {/* ================= PUBLIC ROUTES ================= */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Stripe Return Routes */}
            <Route path="/stripe/success" element={<StripeSuccess />} />
            <Route path="/stripe/refresh" element={<StripeRefresh />} />

            {/* ================= FARMER ROUTES ================= */}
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

            {/* ================= TRADER ROUTES ================= */}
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

            {/* ================= MEDIATOR ROUTES ================= */}
            <Route
              path="/mediator"
              element={
                <ProtectedRoute role="mediator">
                  <MediatorLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<MediatorDashboard />} />
              <Route path="tasks" element={<AssignedTasks />} />
              <Route path="verify" element={<MediatorVerify />} />
              <Route path="payments" element={<MediatorPayments />} />
              <Route path="escrow" element={<EscrowDashboard />} />
              <Route path="ai-insights" element={<AIDemandForecast />} />
            </Route>

            {/* ================= FALLBACK ================= */}
            <Route path="*" element={<Navigate to="/login" replace />} />

          </Routes>

          {/* Global Floating AI Chatbot */}
          <AIchatbot />

        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  )
}