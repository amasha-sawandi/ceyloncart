import { useEffect, useState } from 'react'

import {
  Users,
  Package,
  ShoppingCart,
  Wallet,
  ArrowRight,
  Layers,
  Star,
  ShieldCheck,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  TrendingUp,
  CreditCard,
  CheckCircle2,
  Clock,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { useAuthStore } from '../../store/authStore'

import userService from '../../services/userService'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import orderService from '../../services/orderService'
import paymentService from '../../services/paymentService'
import reviewService from '../../services/reviewService'

import type { UserStats } from '../../types/user'
import type { Product, ProductStats } from '../../types/product'
import type { Order, OrderStats } from '../../types/order'
import type { PaymentStats } from '../../types/payment'
import type { ReviewStats } from '../../types/review'

interface DashboardData {
  users: UserStats
  products: ProductStats
  productList: Product[]
  categories: number
  orders: OrderStats
  recentOrders: Order[]
  payments: PaymentStats
  reviews: ReviewStats
}

interface ChartItem {
  label: string
  value: number
  color: string
}

const number = (value: number) =>
  value.toLocaleString('en-LK')

const currency = (value: number) =>
  `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatLabel = (value: string) =>
  value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())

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

function DistributionChart({
  title,
  items,
}: {
  title: string
  items: ChartItem[]
}) {
  const total = items.reduce(
    (sum, item) => sum + item.value,
    0
  )

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <h2 className="text-lg font-bold text-slate-900">
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        Total: {number(total)}
      </p>

      <div className="mt-6 space-y-5">

        {items.map((item) => {
          const percentage = total
            ? (item.value / total) * 100
            : 0

          return (
            <div key={item.label}>

              <div className="mb-2 flex items-center justify-between gap-3 text-sm">

                <span className="font-medium text-slate-600">
                  {item.label}
                </span>

                <span className="font-semibold text-slate-900">
                  {number(item.value)} ({percentage.toFixed(0)}%)
                </span>

              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100">

                <div
                  className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                  style={{ width: `${percentage}%` }}
                />

              </div>

            </div>
          )
        })}

      </div>

    </section>
  )
}

function DashboardContent() {
  const user = useAuthStore((state) => state.user)

  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const [
          users,
          products,
          categories,
          orders,
          recentOrders,
          payments,
          reviews,
        ] = await Promise.all([
          userService.getUserStats(),
          productService.getProducts(),
          categoryService.getCategories(),
          orderService.getOrderStats(),
          orderService.getOrders({
            page: 1,
            limit: 5,
          }),
          paymentService.getPaymentStats(),
          reviewService.getReviewStats(),
        ])

        if (
          !users.success ||
          !products.success ||
          !categories.success ||
          !orders.success ||
          !recentOrders.success ||
          !payments.success ||
          !reviews.success
        ) {
          throw new Error('Unable to load dashboard statistics.')
        }

        if (!active) return

        setData({
          users: users.stats,
          products: products.statistics,
          productList: products.products,
          categories: categories.categories.length,
          orders: orders.stats,
          recentOrders: recentOrders.orders,
          payments: payments.stats,
          reviews: reviews.data,
        })

        setLastUpdated(new Date())

      } catch {
        if (!active) return

        setError(
          'Unable to load dashboard data. Please check your backend connection and try again.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadDashboard()

    return () => {
      active = false
    }
  }, [refreshKey])

  const lowStockProducts = data
    ? data.productList
        .filter((product) => product.isActive && product.stock <= 5)
        .sort((a, b) => a.stock - b.stock)
    : []

  const statistics = data
    ? [
        {
          title: 'Total Users',
          value: number(data.users.totalUsers),
          description: `${data.users.activeUsers} active accounts`,
          icon: Users,
          color: 'bg-blue-50 text-blue-600',
        },
        {
          title: 'Total Products',
          value: number(data.products.total),
          description: `${data.products.approved} approved products`,
          icon: Package,
          color: 'bg-violet-50 text-violet-600',
        },
        {
          title: 'Total Orders',
          value: number(data.orders.totalOrders),
          description: 'All marketplace orders',
          icon: ShoppingCart,
          color: 'bg-amber-50 text-amber-600',
        },
        {
          title: 'Net Collected',
          value: currency(data.payments.netCollected),
          description: 'Collections after refunds',
          icon: Wallet,
          color: 'bg-emerald-50 text-emerald-600',
        },
        {
          title: 'Active Categories',
          value: number(data.categories),
          description: 'Marketplace categories',
          icon: Layers,
          color: 'bg-indigo-50 text-indigo-600',
        },
        {
          title: 'Total Payments',
          value: number(data.payments.totalPayments),
          description: 'Recorded transactions',
          icon: CreditCard,
          color: 'bg-cyan-50 text-cyan-600',
        },
        {
          title: 'Gross Order Value',
          value: currency(data.orders.grossOrderValue),
          description: 'Includes cancelled orders',
          icon: TrendingUp,
          color: 'bg-teal-50 text-teal-600',
        },
        {
          title: 'Customer Rating',
          value: data.reviews.averageRating.toFixed(1) + ' / 5',
          description: `${data.reviews.approvedReviews} approved reviews`,
          icon: Star,
          color: 'bg-yellow-50 text-yellow-600',
        },
      ]
    : []

  return (
    <div className="space-y-6">

      <section className="rounded-2xl bg-slate-900 p-6 text-white sm:p-8">

        <div className="flex flex-wrap items-start justify-between gap-4">

          <div>

            <div className="flex items-center gap-2 text-sm text-slate-300">

              <ShieldCheck size={18} />
              Administration Center

            </div>

            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">

              Welcome back, {user?.name || 'Admin'}!

            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">

              Monitor marketplace performance, manage operations
              and review your latest business activity.

            </p>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => setRefreshKey((value) => value + 1)}
            className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold hover:bg-white/20 disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh Data

          </button>

        </div>

        {lastUpdated && (
          <p className="mt-5 text-xs text-slate-400">

            Last updated: {lastUpdated.toLocaleString('en-GB', {
              timeZone: 'Asia/Colombo',
            })}

          </p>
        )}

      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >

          <AlertCircle size={20} />

          {error}

          {data && ' Showing previously loaded data.'}

        </div>
      )}

      {loading && !data && (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">

          <div className="flex flex-col items-center gap-3">

            <LoaderCircle
              size={36}
              className="animate-spin text-slate-600"
            />

            <p className="text-sm text-slate-500">
              Loading marketplace statistics...
            </p>

          </div>

        </div>
      )}

      {data && (
        <>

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

                  <h3 className="mt-2 break-words text-2xl font-bold text-slate-900">
                    {stat.value}
                  </h3>

                  <p className="mt-2 text-xs text-slate-500">
                    {stat.description}
                  </p>

                </div>
              )
            })}

          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <h2 className="flex items-center gap-2 text-lg font-bold">

              <Clock size={22} />
              Requires Attention

            </h2>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">

              {[
                {
                  title: 'Pending Products',
                  value: data.products.pending,
                  path: '/products',
                },
                {
                  title: 'Pending Reviews',
                  value: data.reviews.pendingReviews,
                  path: '/reviews',
                },
                {
                  title: 'Low Stock Products',
                  value: lowStockProducts.length,
                  path: '/products',
                },
              ].map((item) => (

                <Link
                  key={item.title}
                  to={item.path}
                  className="rounded-xl border border-amber-100 bg-amber-50 p-4 transition hover:border-amber-300"
                >

                  <p className="text-sm font-medium text-amber-800">
                    {item.title}
                  </p>

                  <div className="mt-2 flex items-center justify-between">

                    <span className="text-2xl font-bold text-amber-900">
                      {item.value}
                    </span>

                    <ArrowRight size={18} className="text-amber-700" />

                  </div>

                </Link>

              ))}

            </div>

          </section>

          <div className="grid items-start gap-6 lg:grid-cols-2">

            <DistributionChart
              title="User Role Distribution"
              items={[
                {
                  label: 'Customers',
                  value: data.users.totalCustomers,
                  color: 'bg-blue-500',
                },
                {
                  label: 'Sellers',
                  value: data.users.totalSellers,
                  color: 'bg-violet-500',
                },
                {
                  label: 'Administrators',
                  value: data.users.totalAdmins,
                  color: 'bg-slate-600',
                },
              ]}
            />

            <DistributionChart
              title="Product Status"
              items={[
                {
                  label: 'Approved',
                  value: data.products.approved,
                  color: 'bg-emerald-500',
                },
                {
                  label: 'Pending',
                  value: data.products.pending,
                  color: 'bg-amber-500',
                },
                {
                  label: 'Rejected',
                  value: data.products.rejected,
                  color: 'bg-red-500',
                },
              ]}
            />

            <DistributionChart
              title="Order Status Distribution"
              items={Object.entries(data.orders.orderStatuses)
                .map(([status, count]) => ({
                  label: formatLabel(status),
                  value: count,
                  color:
                    status === 'delivered' || status === 'completed'
                      ? 'bg-emerald-500'
                      : status === 'cancelled'
                        ? 'bg-red-500'
                        : 'bg-slate-500',
                }))}
            />

            <DistributionChart
              title="Customer Rating Distribution"
              items={[5, 4, 3, 2, 1].map((rating) => ({
                label: `${rating} Star${rating > 1 ? 's' : ''}`,
                value: data.reviews.ratingDistribution[rating] ?? 0,
                color: 'bg-amber-400',
              }))}
            />

          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-lg font-bold">
                Payment Overview
              </h2>

              <Link
                to="/payments"
                className="text-sm font-semibold text-slate-600 hover:underline"
              >
                View Payments
              </Link>

            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

              {[
                {
                  label: 'Gross Collected',
                  value: data.payments.grossCollected,
                },
                {
                  label: 'Total Refunded',
                  value: data.payments.totalRefunded,
                },
                {
                  label: 'Net Collected',
                  value: data.payments.netCollected,
                },
                {
                  label: 'Pending Amount',
                  value: data.payments.pendingAmount,
                },
                {
                  label: 'Failed Amount',
                  value: data.payments.failedAmount,
                },
                {
                  label: 'Chargeback Amount',
                  value: data.payments.chargebackAmount,
                },
              ].map((item) => (

                <div
                  key={item.label}
                  className="rounded-xl bg-slate-50 p-4"
                >

                  <p className="text-sm text-slate-500">
                    {item.label}
                  </p>

                  <p className="mt-2 break-words text-xl font-bold">
                    {currency(item.value)}
                  </p>

                </div>

              ))}

            </div>

          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-lg font-bold">
                Recent Orders
              </h2>

              <Link
                to="/orders"
                className="text-sm font-semibold text-slate-600 hover:underline"
              >
                View All Orders
              </Link>

            </div>

            <div className="mt-5 overflow-x-auto">

              <table className="w-full min-w-[650px] text-left text-sm">

                <thead className="bg-slate-50 text-slate-500">

                  <tr>
                    <th className="p-3">Order Number</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {data.recentOrders.map((order) => (

                    <tr key={order._id}>

                      <td className="p-3 font-medium">
                        {order.orderNumber}
                      </td>

                      <td className="p-3 text-slate-600">

                        {order.customer &&
                        typeof order.customer === 'object'
                          ? order.customer.name
                          : order.shippingAddress.fullName}

                      </td>

                      <td className="p-3 font-semibold">
                        {currency(order.totalAmount)}
                      </td>

                      <td className="p-3">

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          order.status === 'delivered' ||
                          order.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.status === 'cancelled'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-slate-100 text-slate-700'
                        }`}>

                          {formatLabel(order.status)}

                        </span>

                      </td>

                      <td className="p-3">

                        <Link
                          to={`/orders/${order._id}`}
                          className="font-semibold text-slate-700 hover:underline"
                        >
                          View
                        </Link>

                      </td>

                    </tr>

                  ))}

                  {data.recentOrders.length === 0 && (

                    <tr>

                      <td
                        colSpan={5}
                        className="p-8 text-center text-slate-500"
                      >
                        No orders available.
                      </td>

                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-lg font-bold">
                Low Stock Products
              </h2>

              <Link
                to="/products"
                className="text-sm font-semibold text-slate-600 hover:underline"
              >
                Manage Products
              </Link>

            </div>

            <p className="mt-1 text-sm text-slate-500">
              Active products with 5 or fewer units remaining.
            </p>

            <div className="mt-5 divide-y divide-slate-100">

              {lowStockProducts.slice(0, 5).map((product) => (

                <div
                  key={product._id}
                  className="flex items-center justify-between gap-4 py-4"
                >

                  <div className="flex items-center gap-3">

                    {product.images?.[0] ? (

                      <img
                        src={product.images[0]}
                        alt={product.name}
                        loading="lazy"
                        className="h-12 w-12 rounded-lg bg-slate-100 object-cover"
                      />

                    ) : (

                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">

                        <Package size={22} className="text-slate-400" />

                      </div>

                    )}

                    <div>

                      <p className="font-semibold text-slate-900">
                        {product.name}
                      </p>

                      <p className="text-xs text-slate-500">
                        {product.seller?.name || 'Unknown seller'}
                      </p>

                    </div>

                  </div>

                  <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                    product.stock === 0
                      ? 'bg-red-50 text-red-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}>

                    {product.stock === 0
                      ? 'Out of stock'
                      : `${product.stock} left`}

                  </span>

                </div>

              ))}

              {lowStockProducts.length === 0 && (

                <div className="flex items-center gap-2 py-5 text-sm text-emerald-700">

                  <CheckCircle2 size={20} />

                  No low stock products.

                </div>

              )}

            </div>

          </section>

        </>
      )}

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

export default function DashboardPage() {
  const token = useAuthStore((state) => state.token)

  if (!token) return null

  return <DashboardContent key={token} />
}
