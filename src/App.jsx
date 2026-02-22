// agriconnect/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import { useAuth } from './hooks/useAuth.js'

import LoginPage from './pages/LoginPage.jsx'
import Register from './pages/Register.jsx'

// Farmer pages
import FarmerDashboard from './pages/farmer/FarmerDashboard.jsx'
import MyListings from './pages/farmer/MyListings.jsx'
import AddListing from './pages/farmer/AddListing.jsx'
import EditListing from './pages/farmer/EditListing.jsx'
import BidsReceived from './pages/farmer/BidsReceived.jsx'
import FarmerPayments from './pages/farmer/FarmerPayments.jsx'

// Trader pages
import TraderDashboard from './pages/trader/TraderDashboard.jsx'
import BrowseListings from './pages/trader/BrowseListings.jsx'
import MyBids from './pages/trader/MyBids.jsx'
import MyOrders from './pages/trader/MyOrders.jsx'
import TraderPayments from './pages/trader/TraderPayments.jsx'

// Mediator pages
import MediatorDashboard from './pages/mediator/MediatorDashboard.jsx'
import AssignedTasks from './pages/mediator/AssignedTasks.jsx'
import QualityVerify from './pages/mediator/QualityVerify.jsx'
import MediatorPayments from './pages/mediator/MediatorPayments.jsx'

import PageWrapper from './components/layout/PageWrapper.jsx'
import Toast from './components/ui/Toast.jsx'

/* ── Protected route guard ── */
function RequireAuth({ children, allowedRoles }) {
  const { user, loading } = useAuth()

  if (loading)
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', fontFamily: 'DM Sans,sans-serif', color: '#6b8f73',
      }}>
        Loading…
      </div>
    )

  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to="/" replace />

  return children
}

/* ── Role home redirect ── */
function RoleHome() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  const homes = { farmer: '/farmer', trader: '/trader', mediator: '/mediator' }
  return <Navigate to={homes[user.role] || '/login'} replace />
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<Register />} />
      <Route path="/"         element={<RoleHome />} />

      {/* ── Farmer ── */}
      <Route path="/farmer" element={
        <RequireAuth allowedRoles={['farmer']}><PageWrapper /></RequireAuth>
      }>
        <Route index                  element={<FarmerDashboard />} />
        <Route path="listings"        element={<MyListings />} />
        <Route path="listings/add"    element={<AddListing />} />
        <Route path="listings/edit/:id" element={<EditListing />} />
        <Route path="bids"            element={<BidsReceived />} />
        <Route path="payments"        element={<FarmerPayments />} />
      </Route>

      {/* ── Trader ── */}
      <Route path="/trader" element={
        <RequireAuth allowedRoles={['trader']}><PageWrapper /></RequireAuth>
      }>
        <Route index             element={<TraderDashboard />} />
        <Route path="browse"     element={<BrowseListings />} />
        <Route path="bids"       element={<MyBids />} />
        <Route path="orders"     element={<MyOrders />} />
        <Route path="payments"   element={<TraderPayments />} />
      </Route>

      {/* ── Mediator ── */}
      <Route path="/mediator" element={
        <RequireAuth allowedRoles={['mediator']}><PageWrapper /></RequireAuth>
      }>
        <Route index           element={<MediatorDashboard />} />
        <Route path="tasks"    element={<AssignedTasks />} />
        <Route path="verify"   element={<QualityVerify />} />
        <Route path="payments" element={<MediatorPayments />} />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <NotificationProvider>
          <Toast />
          <AppRoutes />
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}