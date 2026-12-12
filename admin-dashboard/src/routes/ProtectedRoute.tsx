import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'

import { LoaderCircle } from 'lucide-react'

import { useAuthStore } from '../store/authStore'

export default function ProtectedRoute() {
  const location = useLocation()

  const {
    user,
    isAuthenticated,
    isInitialized,
  } = useAuthStore()

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <LoaderCircle
            size={36}
            className="animate-spin text-brand-primary"
          />

          <p className="text-sm text-slate-500">
            Verifying administrator session...
          </p>
        </div>
      </div>
    )
  }

  if (
    !isAuthenticated ||
    !user ||
    user.role !== 'admin' ||
    user.isActive === false
  ) {
    return (
      <Navigate
        to="/login"
        state={{ from: location.pathname }}
        replace
      />
    )
  }

  return <Outlet />
}