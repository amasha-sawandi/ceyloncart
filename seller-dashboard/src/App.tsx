import { useEffect } from 'react'

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

// Authentication
import LoginPage from './pages/auth/LoginPage'

// Dashboard
import DashboardPage from './pages/dashboard/DashboardPage'
import PlaceholderPage from './pages/dashboard/PlaceholderPage'

// Product Management
import ProductsPage from './pages/products/ProductsPage'
import AddProductPage from './pages/products/AddProductPage'
import EditProductPage from './pages/products/EditProductPage'

// Order Management
import OrdersPage from './pages/orders/OrdersPage'
import OrderDetailsPage from './pages/orders/OrderDetailsPage'

// Layout and Protected Routes
import ProtectedRoute from './routes/ProtectedRoute'
import DashboardLayout from './components/layout/DashboardLayout'

// Authentication Store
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">

        <LoaderCircle
          size={36}
          className="animate-spin text-slate-700"
        />

        <p className="text-sm text-slate-500">
          Loading Seller Center...
        </p>

      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>

        {/* Default Route */}

        <Route
          path="/"
          element={
            <Navigate to="/dashboard" replace />
          }
        />

        {/* Authentication */}

        <Route
          path="/login"
          element={<LoginPage />}
        />

        {/* Protected Seller Routes */}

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
              element={
                <PlaceholderPage
                  title="Payments"
                  description="Manage your payments and transactions."
                />
              }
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

        {/* Fallback Route */}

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