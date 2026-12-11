import { useEffect } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

import LoginPage from './pages/auth/LoginPage'
import DashboardPage from './pages/dashboard/DashboardPage'
import PlaceholderPage from './pages/dashboard/PlaceholderPage'

import ProductsPage from './pages/products/ProductsPage'
import AddProductPage from './pages/products/AddProductPage'
import EditProductPage from './pages/products/EditProductPage'

import OrdersPage from './pages/orders/OrdersPage'
import OrderDetailsPage from './pages/orders/OrderDetailsPage'

import PaymentsPage from './pages/payments/PaymentsPage'
import PaymentDetailsPage from './pages/payments/PaymentDetailsPage'

import ProtectedRoute from './routes/ProtectedRoute'
import DashboardLayout from './components/layout/DashboardLayout'

import { useAuthStore } from './store/authStore'

function App() {
  const initialize = useAuthStore(
    (state) => state.initialize,
  )

  const isInitialized = useAuthStore(
    (state) => state.isInitialized,
  )

  useEffect(() => {
    void initialize()
  }, [initialize])

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            size={36}
            className="animate-spin text-slate-700"
          />

          <p className="text-sm text-slate-500">
            Loading CeylonCart Seller Center...
          </p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <Navigate to="/dashboard" replace />
          }
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>

            {/* Dashboard */}

            <Route
              path="/dashboard"
              element={<DashboardPage />}
            />

            {/* Product Management */}

            <Route
              path="/products"
              element={<ProductsPage />}
            />

            <Route
              path="/products/add"
              element={<AddProductPage />}
            />

            <Route
              path="/products/:id/edit"
              element={<EditProductPage />}
            />

            {/* Order Management */}

            <Route
              path="/orders"
              element={<OrdersPage />}
            />

            <Route
              path="/orders/:id"
              element={<OrderDetailsPage />}
            />

            {/* Payment Management */}

            <Route
              path="/payments"
              element={<PaymentsPage />}
            />

            <Route
              path="/payments/:id"
              element={<PaymentDetailsPage />}
            />

            {/* Customer Reviews */}

            <Route
              path="/reviews"
              element={
                <PlaceholderPage
                  title="Customer Reviews"
                  description="Monitor customer ratings and feedback."
                />
              }
            />

            {/* Seller Settings */}

            <Route
              path="/settings"
              element={
                <PlaceholderPage
                  title="Settings"
                  description="Manage your seller account and preferences."
                />
              }
            />

          </Route>
        </Route>

        <Route
          path="*"
          element={
            <Navigate to="/dashboard" replace />
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App