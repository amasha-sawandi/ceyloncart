import { useEffect, useState } from 'react'

import {
  Wallet,
  ShoppingCart,
  Package,
  Clock3,
  ArrowUpRight,
  Plus,
  ClipboardList,
  Store,
  Star,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  TrendingUp,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { useAuthStore } from '../../store/authStore'

import orderService from '../../services/orderService'
import productService from '../../services/productService'
import paymentService from '../../services/paymentService'

import type {
  Order,
  OrderStatistics,
  SellerOrderStatus,
} from '../../types/order'

import type {
  Product,
  ProductStatistics,
} from '../../types/product'

import type {
  SellerPaymentStats,
} from '../../types/payment'

interface DashboardData {
  orders: Order[]
  orderStats: OrderStatistics
  products: Product[]
  productStats: ProductStatistics
  paymentStats: SellerPaymentStats
}

const formatCurrency = (amount: number) =>
  `Rs. ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Colombo',
  })

const statusColors: Record<SellerOrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  processing: 'bg-violet-50 text-violet-700',
  shipped: 'bg-indigo-50 text-indigo-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
}

const quickActions = [
  {
    title: 'Add Product',
    description: 'Create a new product listing',
    icon: Plus,
    path: '/products/add',
  },
  {
    title: 'Manage Orders',
    description: 'View and process customer orders',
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

const cardClass =
  'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'

interface ChartRowProps {
  label: string
  value: number
  total: number
  color: string
}

function ChartRow({
  label,
  value,
  total,
  color,
}: ChartRowProps) {
  const percentage =
    total > 0
      ? Math.min(100, (value / total) * 100)
      : 0

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-slate-600">
          {label}
        </span>

        <span className="font-semibold text-slate-800">
          {value}
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

function DashboardContent() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)

  const [data, setData] =
    useState<DashboardData | null>(null)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    if (!token) return

    let active = true

    const loadDashboard = async () => {
      setIsLoading(true)
      setError('')
      setData(null)

      try {
        const [
          orderResponse,
          orderStatsResponse,
          productResponse,
          paymentStatsResponse,
        ] = await Promise.all([
          orderService.getOrders({
            page: 1,
            limit: 5,
          }),

          orderService.getOrderStats(),

          productService.getMyProducts(),

          paymentService.getSellerPaymentStats(),
        ])

        if (
          !active ||
          useAuthStore.getState().token !== token
        ) {
          return
        }

        if (
          !orderResponse.success ||
          !orderStatsResponse.success ||
          !productResponse.success ||
          !paymentStatsResponse.success
        ) {
          throw new Error(
            'Unable to load dashboard statistics.',
          )
        }

        setData({
          orders: orderResponse.orders,
          orderStats: orderStatsResponse.stats,
          products: productResponse.products,
          productStats: productResponse.statistics,
          paymentStats: paymentStatsResponse.stats,
        })
      } catch (err) {
        if (
          !active ||
          useAuthStore.getState().token !== token
        ) {
          return
        }

        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load dashboard data.',
        )
      } finally {
        if (
          active &&
          useAuthStore.getState().token === token
        ) {
          setIsLoading(false)
        }
      }
    }

    void loadDashboard()

    return () => {
      active = false
    }
  }, [token, refreshKey])

  const today = new Date().toLocaleDateString(
    'en-LK',
    {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Colombo',
    },
  )

  const stats = [
    {
      title: 'Net COD Collected',
      value: data
        ? formatCurrency(
            data.paymentStats.netCollected,
          )
        : '—',
      description: 'Verified collections after refunds',
      icon: Wallet,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Total Orders',
      value: data
        ? data.orderStats.totalOrders.toString()
        : '—',
      description: 'All seller orders',
      icon: ShoppingCart,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Total Products',
      value: data
        ? data.productStats.total.toString()
        : '—',
      description: 'Your product listings',
      icon: Package,
      color: 'bg-violet-50 text-violet-600',
    },
    {
      title: 'Pending Orders',
      value: data
        ? data.orderStats.pending.toString()
        : '—',
      description: 'Orders awaiting confirmation',
      icon: Clock3,
      color: 'bg-amber-50 text-amber-600',
    },
  ]

  const orderStatuses = data
    ? [
        {
          label: 'Pending',
          value: data.orderStats.pending,
          color: 'bg-amber-500',
        },
        {
          label: 'Confirmed',
          value: data.orderStats.confirmed,
          color: 'bg-blue-500',
        },
        {
          label: 'Processing',
          value: data.orderStats.processing,
          color: 'bg-violet-500',
        },
        {
          label: 'Shipped',
          value: data.orderStats.shipped,
          color: 'bg-indigo-500',
        },
        {
          label: 'Delivered',
          value: data.orderStats.delivered,
          color: 'bg-emerald-500',
        },
        {
          label: 'Cancelled',
          value: data.orderStats.cancelled,
          color: 'bg-red-500',
        },
      ]
    : []

  const lowStockProducts = (data?.products || [])
    .filter(
      (product) =>
        product.isActive && product.stock <= 5,
    )
    .sort((a, b) => a.stock - b.stock)

  const recentOrders = (data?.orders || [])
    .flatMap((order) =>
      order.sellerOrders
        .filter(
          (sellerOrder) =>
            sellerOrder.seller === user?.id,
        )
        .map((sellerOrder) => ({
          order,
          sellerOrder,
        })),
    )
    .sort(
      (a, b) =>
        new Date(b.order.createdAt).getTime() -
        new Date(a.order.createdAt).getTime(),
    )
    .slice(0, 5)

  const paymentOverview = data
    ? [
        {
          label: 'Gross Collected',
          amount: data.paymentStats.grossCollected,
          color: 'text-emerald-600',
        },
        {
          label: 'Pending Payments',
          amount: data.paymentStats.pendingAmount,
          color: 'text-amber-600',
        },
        {
          label: 'Total Refunded',
          amount: data.paymentStats.totalRefunded,
          color: 'text-red-600',
        },
        {
          label: 'Net Collected',
          amount: data.paymentStats.netCollected,
          color: 'text-slate-900',
        },
      ]
    : []

  return (
    <div className="space-y-7">

      {/* Page Header */}

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor your store performance and business activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
            {today}
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={() =>
              setRefreshKey((value) => value + 1)
            }
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={
                isLoading ? 'animate-spin' : ''
              }
            />

            Refresh
          </button>
        </div>
      </section>

      {/* Welcome Banner */}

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
            to="/products/add"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <Plus size={18} />
            Add New Product
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>

      {/* Loading */}

      {isLoading && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-slate-500">
          <LoaderCircle
            size={22}
            className="animate-spin"
          />

          Loading dashboard analytics...
        </div>
      )}

      {/* Error */}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-100 bg-red-50 p-5">
          <div className="flex items-center gap-3 text-red-700">
            <AlertCircle size={22} />

            <div>
              <p className="font-semibold">
                Unable to load dashboard
              </p>

              <p className="text-sm">
                {error}
              </p>
            </div>
          </div>

          <button
            onClick={() =>
              setRefreshKey((value) => value + 1)
            }
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Statistics Cards */}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.title}
            className={cardClass}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                {stat.title}
              </p>

              <div
                className={`rounded-xl p-3 ${stat.color}`}
              >
                <stat.icon size={22} />
              </div>
            </div>

            <p className="mt-5 break-words text-2xl font-bold text-slate-900">
              {stat.value}
            </p>

            <p className="mt-2 text-xs text-slate-500">
              {stat.description}
            </p>
          </article>
        ))}
      </section>

      {data && !isLoading && !error && (
        <>

          {/* Order Analytics */}

          <section className="grid gap-6 xl:grid-cols-2">
            <article className={cardClass}>
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3">
                  <BarChart3
                    size={22}
                    className="text-blue-600"
                  />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Order Status Overview
                  </h3>

                  <p className="text-sm text-slate-500">
                    Distribution of your seller orders
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {orderStatuses.map((status) => (
                  <ChartRow
                    key={status.label}
                    label={status.label}
                    value={status.value}
                    total={data.orderStats.totalOrders}
                    color={status.color}
                  />
                ))}
              </div>
            </article>

            {/* Payment Analytics */}

            <article className={cardClass}>
              <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-3">
                  <TrendingUp
                    size={22}
                    className="text-emerald-600"
                  />
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Payment Overview
                  </h3>

                  <p className="text-sm text-slate-500">
                    Cash on delivery collections
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {paymentOverview.map((payment) => (
                  <div
                    key={payment.label}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
                  >
                    <span className="text-sm text-slate-600">
                      {payment.label}
                    </span>

                    <span
                      className={`font-bold ${payment.color}`}
                    >
                      {formatCurrency(payment.amount)}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Collections are not seller payouts.
                Online payments are excluded.
              </p>

              <Link
                to="/payments"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:underline"
              >
                View Payments
                <ArrowUpRight size={16} />
              </Link>
            </article>
          </section>

          {/* Product Analytics */}

          <section className="grid gap-6 xl:grid-cols-2">
            <article className={cardClass}>
              <h3 className="text-lg font-bold text-slate-900">
                Product Overview
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Product approval and listing statistics
              </p>

              <div className="mt-6 space-y-5">
                <ChartRow
                  label="Approved Products"
                  value={data.productStats.approved}
                  total={data.productStats.total}
                  color="bg-emerald-500"
                />

                <ChartRow
                  label="Pending Approval"
                  value={data.productStats.pending}
                  total={data.productStats.total}
                  color="bg-amber-500"
                />

                <ChartRow
                  label="Rejected Products"
                  value={data.productStats.rejected}
                  total={data.productStats.total}
                  color="bg-red-500"
                />
              </div>

              <Link
                to="/products"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:underline"
              >
                Manage Products
                <ArrowUpRight size={16} />
              </Link>
            </article>

            {/* Low Stock Products */}

            <article className={cardClass}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Inventory Alerts
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Products with 5 or fewer units
                  </p>
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                  <AlertTriangle size={22} />
                </div>
              </div>

              {lowStockProducts.length === 0 ? (
                <div className="mt-6 flex flex-col items-center rounded-xl bg-emerald-50 p-6 text-center">
                  <CheckCircle2
                    size={32}
                    className="text-emerald-600"
                  />

                  <p className="mt-3 font-semibold text-emerald-700">
                    No inventory alerts
                  </p>

                  <p className="mt-1 text-xs text-emerald-600">
                    No active products are below the stock threshold.
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {lowStockProducts
                    .slice(0, 5)
                    .map((product) => (
                      <Link
                        key={product._id}
                        to={`/products/${product._id}/edit`}
                        className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package
                              size={20}
                              className="text-slate-400"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {product.sku}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            product.stock === 0
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {product.stock === 0
                            ? 'Out of stock'
                            : `${product.stock} left`}
                        </span>
                      </Link>
                    ))}

                  <Link
                    to="/products"
                    className="inline-block text-sm font-semibold text-slate-700 hover:underline"
                  >
                    View all products
                  </Link>
                </div>
              )}
            </article>
          </section>

          {/* Recent Orders */}

          <section className={cardClass}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Recent Orders
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Your latest customer orders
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
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    {[
                      'Order Number',
                      'Customer',
                      'Date',
                      'Amount',
                      'Status',
                      'Action',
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

                <tbody className="divide-y divide-slate-100">
                  {recentOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-12 text-center text-slate-400"
                      >
                        No recent orders found.
                      </td>
                    </tr>
                  ) : (
                    recentOrders.map(
                      ({ order, sellerOrder }) => (
                        <tr
                          key={sellerOrder._id}
                          className="hover:bg-slate-50"
                        >
                          <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">
                            {order.orderNumber}
                          </td>

                          <td className="px-4 py-4 text-slate-600">
                            {order.shippingAddress.fullName}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                            {formatDate(order.createdAt)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 font-semibold text-slate-800">
                            {formatCurrency(
                              sellerOrder.totalAmount,
                            )}
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${
                                statusColors[
                                  sellerOrder.status
                                ]
                              }`}
                            >
                              {sellerOrder.status}
                            </span>
                          </td>

                          <td className="px-4 py-4">
                            <Link
                              to={`/orders/${order._id}`}
                              className="inline-flex items-center gap-1 font-medium text-slate-700 hover:underline"
                            >
                              View
                              <ArrowUpRight size={14} />
                            </Link>
                          </td>
                        </tr>
                      ),
                    )
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Quick Actions */}

      <section className={cardClass}>
        <h3 className="text-lg font-bold text-slate-900">
          Quick Actions
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Access your frequently used seller tools
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              to={action.path}
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-4 transition hover:bg-slate-50"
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

              <ArrowUpRight
                size={16}
                className="text-slate-400"
              />
            </Link>
          ))}
        </div>
      </section>

      <footer className="pb-4 text-center text-xs text-slate-400">
        CeylonCart Seller Center · Business Analytics
      </footer>
    </div>
  )
}

export default function DashboardPage() {
  const token = useAuthStore((state) => state.token)

  if (!token) return null

  return <DashboardContent key={token} />
}