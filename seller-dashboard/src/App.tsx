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
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="/login"
          element={<LoginPage />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route
              path="/dashboard"
              element={<DashboardPage />}
            />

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

            <Route
              path="/orders"
              element={
                <PlaceholderPage
                  title="Order Management"
                  description="Manage and process customer orders."
                />
              }
            />

            <Route
              path="/payments"
              element={
                <PlaceholderPage
                  title="Payments"
                  description="Manage your payments and transactions."
                />
              }
            />

            <Route
              path="/reviews"
              element={
                <PlaceholderPage
                  title="Customer Reviews"
                  description="Monitor customer ratings and feedback."
                />
              }
            />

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
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App