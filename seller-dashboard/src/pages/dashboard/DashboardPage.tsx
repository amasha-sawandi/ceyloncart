import {
  Wallet,
  ShoppingCart,
  Package,
  Clock3,
  ArrowUpRight,
  Plus,
  BarChart3,
  ClipboardList,
  Store,
  Star,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const stats = [
  {
    title: 'Total Revenue',
    value: '—',
    description: 'Revenue data pending',
    icon: Wallet,
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    title: 'Total Orders',
    value: '—',
    description: 'Order data pending',
    icon: ShoppingCart,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'Total Products',
    value: '—',
    description: 'Product data pending',
    icon: Package,
    color: 'bg-violet-50 text-violet-600',
  },
  {
    title: 'Pending Orders',
    value: '—',
    description: 'Order data pending',
    icon: Clock3,
    color: 'bg-amber-50 text-amber-600',
  },
]

const quickActions = [
  {
    title: 'Add Product',
    description: 'Create a new product listing',
    icon: Plus,
    path: '/products',
  },
  {
    title: 'Manage Orders',
    description: 'View and process orders',
    icon: ClipboardList,
    path: '/orders',
  },
  {
    title: 'View Payments',
    description: 'Manage your transactions',
    icon: Wallet,
    path: '/payments',
  },
  {
    title: 'Customer Reviews',
    description: 'View customer feedback',
    icon: Star,
    path: '/reviews',
  },
]

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user)

  const today = new Date().toLocaleDateString('en-LK', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Welcome back! Here is your business overview.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          {today}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-2xl bg-slate-900 p-7 text-white sm:p-10">
        <Store
          size={180}
          className="absolute -bottom-10 -right-6 text-white/5"
        />

        <div className="relative max-w-2xl">
          <p className="mb-3 text-sm font-medium text-slate-300">
            CEYLONCART SELLER CENTER
          </p>

          <h2 className="text-2xl font-bold sm:text-3xl">
            Welcome, {user?.name}!
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Manage your store, discover new opportunities,
            and grow your business with CeylonCart.
          </p>

          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <Package size={18} />
            Manage Products
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <div className={`rounded-xl p-3 ${stat.color}`}>
                <stat.icon size={22} />
              </div>
            </div>

            <p className="mt-5 text-3xl font-bold text-slate-900">
              {stat.value}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              {stat.description}
            </p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <h3 className="text-lg font-bold text-slate-900">
            Sales Overview
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Track your sales performance.
          </p>

          <div className="mt-6 flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
            <BarChart3 size={48} className="text-slate-300" />

            <p className="mt-4 font-semibold text-slate-600">
              Sales analytics
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Analytics will appear after API integration.
            </p>
          </div>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Quick Actions
          </h3>

          <div className="mt-5 space-y-3">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                to={action.path}
                className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50"
              >
                <div className="rounded-xl bg-slate-100 p-3 text-slate-700">
                  <action.icon size={20} />
                </div>

                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {action.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {action.description}
                  </p>
                </div>

                <ArrowUpRight size={16} className="text-slate-400" />
              </Link>
            ))}
          </div>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Recent Orders
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Your latest customer orders.
            </p>
          </div>

          <Link
            to="/orders"
            className="text-sm font-semibold text-slate-700 hover:underline"
          >
            View All
          </Link>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {[
                  'Order ID',
                  'Customer',
                  'Date',
                  'Amount',
                  'Status',
                ].map((heading) => (
                  <th
                    key={heading}
                    className="whitespace-nowrap px-4 py-4 font-medium"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr>
                <td
                  colSpan={5}
                  className="py-12 text-center text-slate-400"
                >
                  Order data will appear after API integration.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}