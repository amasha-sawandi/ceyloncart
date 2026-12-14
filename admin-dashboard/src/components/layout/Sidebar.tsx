import { NavLink, useNavigate } from 'react-router-dom'

import {

  LayoutDashboard,
  Users,
  Package,
  Layers,
  ShoppingCart,
  Wallet,
  Star,
  Settings,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react'

import { useAuthStore } from '../../store/authStore'

interface SidebarProps {
  onClose?: () => void
}

const menuItems = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Users',
    path: '/users',
    icon: Users,
  },
  {
    label: 'Products',
    path: '/products',
    icon: Package,
  },
  {
    label: 'Categories',
    path: '/categories',
    icon: Layers,
  },
  {
    label: 'Orders',
    path: '/orders',
    icon: ShoppingCart,
  },
  {
    label: 'Payments',
    path: '/payments',
    icon: Wallet,
  },
  {
    label: 'Reviews',
    path: '/reviews',
    icon: Star,
  },
  {
    label: 'Settings',
    path: '/settings',
    icon: Settings,
  },
]

export default function Sidebar({
  onClose,
}: SidebarProps) {
  const navigate = useNavigate()

  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const handleLogout = () => {
    logout()

    navigate('/login', {
      replace: true,
    })
  }

  return (
    <aside className="flex h-full w-64 flex-col bg-brand-dark text-white">

      {/* Logo */}

      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-6">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gold text-brand-dark">
            <img src="/branding/logo.svg" alt="CeylonCart" className="h-11 w-11 rounded-xl" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-brand-gold tracking-tight">
              CeylonCart
            </h1>

            <p className="text-xs text-slate-400">
              Admin Dashboard
            </p>
          </div>

        </div>

        <button
          onClick={onClose}
          aria-label="Close sidebar"
          className="text-slate-400 hover:text-white lg:hidden"
        >
          <X size={21} />
        </button>

      </div>

      {/* Admin Badge */}

      <div className="mx-4 mt-5 flex items-center gap-2 rounded-lg border border-brand-gold/30 bg-brand-gold/10 px-3 py-3">

        <ShieldCheck
          size={19}
          className="text-brand-gold"
        />

        <span className="text-xs font-semibold text-slate-200">
          Administrator Portal
        </span>

      </div>

      {/* Navigation */}

      <nav className="flex-1 overflow-y-auto px-3 py-6">

        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-widest text-brand-gold">
          Management
        </p>

        <div className="space-y-1">

          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-gold text-brand-dark'
                      : 'text-slate-300 hover:bg-brand-gold/10 hover:text-brand-gold'
                  }`
                }
              >
                <Icon size={20} />

                <span>{item.label}</span>
              </NavLink>
            )
          })}

        </div>

      </nav>

      {/* Admin Account */}

      <div className="border-t border-slate-800 p-4">

        <div className="mb-4 flex items-center gap-3">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gold text-brand-dark text-sm font-bold">

            {user?.name?.charAt(0).toUpperCase() || 'A'}

          </div>

          <div className="min-w-0">

            <p className="truncate text-sm font-semibold">
              {user?.name || 'Administrator'}
            </p>

            <p className="truncate text-xs text-slate-400">
              Administrator
            </p>

          </div>

        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-400 transition hover:bg-red-500/10"
        >
          <LogOut size={19} />
          Logout
        </button>

      </div>

    </aside>
  )
}