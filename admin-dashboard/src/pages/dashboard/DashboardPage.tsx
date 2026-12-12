import {
  Users,
  Package,
  ShoppingCart,
  Wallet,
  ArrowRight,
  Layers,
  Star,
  ShieldCheck,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { useAuthStore } from '../../store/authStore'

const statistics = [
  {
    title: 'Total Users',
    icon: Users,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'Total Products',
    icon: Package,
    color: 'bg-violet-50 text-violet-600',
  },
  {
    title: 'Total Orders',
    icon: ShoppingCart,
    color: 'bg-amber-50 text-amber-600',
  },
  {
    title: 'Net Collected',
    icon: Wallet,
    color: 'bg-emerald-50 text-emerald-600',
  },
]

const quickActions = [
  {
    title: 'Manage Users',
    description: 'View customer and seller accounts',
    path: '/users',
    icon: Users,
  },
  {
    title: 'Manage Products',
    description: 'Review and moderate seller products',
    path: '/products',
    icon: Package,
  },
  {
    title: 'Manage Categories',
    description: 'Organize marketplace categories',
    path: '/categories',
    icon: Layers,
  },
  {
    title: 'Manage Orders',
    description: 'Monitor marketplace orders',
    path: '/orders',
    icon: ShoppingCart,
  },
  {
    title: 'Manage Payments',
    description: 'Verify payments and monitor refunds',
    path: '/payments',
    icon: Wallet,
  },
  {
    title: 'Manage Reviews',
    description: 'Moderate customer feedback',
    path: '/reviews',
    icon: Star,
  },
]

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user)

  return (
    <div className="space-y-6">

      {/* Welcome Banner */}

      <section className="rounded-2xl bg-slate-900 p-6 text-white sm:p-8">

        <div className="flex items-center gap-2 text-sm text-slate-300">

          <ShieldCheck size={18} />

          Administration Center

        </div>

        <h2 className="mt-4 text-2xl font-bold sm:text-3xl">

          Welcome back, {user?.name || 'Admin'}!

        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">

          Manage and monitor your CeylonCart marketplace
          from one centralized dashboard.

        </p>

      </section>

      {/* Statistics */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {statistics.map((stat) => {
          const Icon = stat.icon

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >

              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${stat.color}`}>

                <Icon size={24} />

              </div>

              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <h3 className="mt-2 text-3xl font-bold text-slate-900">
                —
              </h3>

              <p className="mt-2 text-xs text-slate-400">
                Live data not connected yet
              </p>

            </div>
          )
        })}

      </section>

      {/* Quick Actions */}

      <section>

        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

          {quickActions.map((action) => {
            const Icon = action.icon

            return (
              <Link
                key={action.path}
                to={action.path}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-400 hover:shadow-md"
              >

                <div className="mb-4 flex items-center justify-between">

                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">

                    <Icon size={23} />

                  </div>

                  <ArrowRight
                    size={19}
                    className="text-slate-400 transition group-hover:translate-x-1"
                  />

                </div>

                <h3 className="font-semibold text-slate-900">
                  {action.title}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  {action.description}
                </p>

              </Link>
            )
          })}

        </div>

      </section>

    </div>
  )
}