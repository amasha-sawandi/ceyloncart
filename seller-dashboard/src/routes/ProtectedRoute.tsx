import { Navigate, Outlet } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'

import { useAuthStore } from '../store/authStore'

export default function ProtectedRoute() {
  const {
    user,
    isInitialized,
    isAuthenticated,
  } = useAuthStore()

  if (!isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <LoaderCircle
          size={36}
          className="animate-spin text-slate-700"
        />
      </div>
    )
  }

  if (
    !isAuthenticated ||
    user?.role !== 'seller'
  ) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}