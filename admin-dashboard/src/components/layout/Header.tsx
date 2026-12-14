import {
  Menu,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react'

import {
  useLocation,
  useNavigate,
} from 'react-router-dom'

import { useAuthStore } from '../../store/authStore'

interface HeaderProps {
  onMenuClick: () => void
}

const pageTitles: Record<string, string> = {
  dashboard: 'Dashboard Overview',
  users: 'User Management',
  products: 'Product Management',
  categories: 'Category Management',
  orders: 'Order Management',
  payments: 'Payment Management',
  reviews: 'Review Management',
  settings: 'Account Settings',
}

export default function Header({
  onMenuClick,
}: HeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const user = useAuthStore((state) => state.user)

  const section =
    location.pathname.split('/')[1]

  const pageTitle =
    pageTitles[section] || 'Admin Dashboard'

  return (
    <header className="sticky top-0 z-20 flex min-h-20 items-center justify-between gap-4 border-b border-brand-gold/30 bg-white px-4 py-4 sm:px-6">

      {/* Page Title */}

      <div className="flex min-w-0 items-center gap-3">

        <button
          onClick={onMenuClick}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-600 hover:bg-brand-light/40 lg:hidden"
        >
          <Menu size={24} />
        </button>

        <div className="min-w-0">

          <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
            {pageTitle}
          </h1>

          <p className="hidden text-xs text-slate-500 sm:block">
            CeylonCart Administration Center
          </p>

        </div>

      </div>

      {/* Account Section */}

      <div className="flex shrink-0 items-center gap-4">

        <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 xl:flex">

          <ShieldCheck size={16} />

          Admin Access

        </div>

        <button
          onClick={() => navigate('/settings')}
          aria-label="Open account settings"
          className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-brand-light/40"
        >

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">

            {user?.name?.charAt(0).toUpperCase() || 'A'}

          </div>

          <div className="hidden max-w-40 text-left sm:block">

            <p className="truncate text-sm font-semibold text-slate-800">
              {user?.name || 'Administrator'}
            </p>

            <p className="text-xs text-slate-500">
              Admin Account
            </p>

          </div>

          <ChevronDown
            size={16}
            className="hidden text-slate-400 sm:block"
          />

        </button>

      </div>

    </header>
  )
}