import {
  Menu,
  ChevronDown,
  UserRound,
  LogOut,
} from 'lucide-react'

import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

interface HeaderProps {
  onMenuClick: () => void
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/products': 'Product Management',
  '/orders': 'Order Management',
  '/payments': 'Payments',
  '/reviews': 'Customer Reviews',
  '/settings': 'Settings',
}

export default function Header({
  onMenuClick,
}: HeaderProps) {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const [showProfile, setShowProfile] = useState(false)

  const title =
    pageTitles[location.pathname] || 'Seller Center'

  return (
    <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-brand-gold/30 bg-white px-4 sm:px-8">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-brand-light/40 lg:hidden"
        >
          <Menu size={24} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            {title}
          </h2>

          <p className="hidden text-xs text-slate-500 sm:block">
            CeylonCart Seller Center
          </p>
        </div>
      </div>

      <div className="relative">
        <button
          onClick={() => setShowProfile(!showProfile)}
          aria-expanded={showProfile}
          className="flex items-center gap-3 rounded-xl p-2 hover:bg-brand-light/40"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-dark font-semibold text-brand-gold">
            {user?.name?.charAt(0).toUpperCase() || 'S'}
          </div>

          <div className="hidden text-left sm:block">
            <p className="max-w-40 truncate text-sm font-semibold text-slate-800">
              {user?.name}
            </p>
            <p className="text-xs text-slate-500">
              Seller
            </p>
          </div>

          <ChevronDown size={16} className="text-slate-400" />
        </button>

        {showProfile && (
          <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <div className="border-b border-slate-100 p-3">
              <p className="font-semibold text-slate-900">
                {user?.name}
              </p>
              <p className="mt-1 break-all text-xs text-slate-500">
                {user?.email}
              </p>
            </div>

            <Link
              to="/settings"
              onClick={() => setShowProfile(false)}
              className="mt-2 flex items-center gap-3 rounded-lg p-3 text-sm text-slate-600 hover:bg-brand-light/40"
            >
              <UserRound size={18} />
              My Profile
            </Link>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-lg p-3 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  )
}