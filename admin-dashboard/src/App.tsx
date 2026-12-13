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

import UsersPage from './pages/users/UsersPage'
import ProductsPage from './pages/products/ProductsPage'
import CategoriesPage from './pages/categories/CategoriesPage'

import OrdersPage from './pages/orders/OrdersPage'
import OrderDetailsPage from './pages/orders/OrderDetailsPage'

import PaymentsPage from './pages/payments/PaymentsPage'
import PaymentDetailsPage from './pages/payments/PaymentDetailsPage'

import ProtectedRoute from './routes/ProtectedRoute'
import DashboardLayout from './components/layout/DashboardLayout'

import { useAuthStore } from './store/authStore'

export default function App() {
  const initialize = useAuthStore(
    (state) => state.initialize
  )

  const isInitialized = useAuthStore(
    (state) => state.isInitialized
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
            Loading CeylonCart Admin...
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
              path="/users"
              element={<UsersPage />}
            />

            <Route
              path="/products"
              element={<ProductsPage />}
            />

            <Route
              path="/categories"
              element={<CategoriesPage />}
            />

            <Route
              path="/orders"
              element={<OrdersPage />}
            />

            <Route
              path="/orders/:id"
              element={<OrderDetailsPage />}
            />

            <Route
              path="/payments"
              element={<PaymentsPage />}
            />

            <Route
              path="/payments/:id"
              element={<PaymentDetailsPage />}
            />

            <Route
              path="/reviews"
              element={
                <PlaceholderPage
                  title="Review Management"
                  description="Moderate marketplace customer reviews."
                />
              }
            />

            <Route
              path="/settings"
              element={
                <PlaceholderPage
                  title="Account Settings"
                  description="Manage administrator account information."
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
