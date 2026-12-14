import {

  LayoutDashboard,
  Package,
  ShoppingCart,
  Wallet,
  Star,
  Settings,
  LogOut,
  X,
} from 'lucide-react'

import { NavLink } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const menuItems = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Products',
    path: '/products',
    icon: Package,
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
  isOpen,
  onClose,
}: SidebarProps) {
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-brand-dark text-white transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-7">
          <div className="rounded-xl bg-brand-gold/15 p-3 text-brand-gold">
            <img src="/branding/logo.svg" alt="CeylonCart" className="h-11 w-11 rounded-xl" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-brand-gold">
              CeylonCart
            </h1>
            <p className="text-xs text-slate-400">
              Seller Center
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-7">
          <p className="mb-4 px-3 text-xs font-semibold tracking-widest text-brand-gold">
            MAIN MENU
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-gold text-brand-dark'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <item.icon size={20} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-gold text-brand-dark font-bold">
              {user?.name?.charAt(0).toUpperCase() || 'S'}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {user?.name}
              </p>
              <p className="text-xs text-slate-400">
                Seller Account
              </p>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-300 hover:bg-red-500/10"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}