import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { useNavigate } from 'react-router-dom'

import {
  Search,
  RefreshCw,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  X,
} from 'lucide-react'

import axios from 'axios'

import OrderStatsCards from '../../components/orders/OrderStatsCards'
import OrderTable from '../../components/orders/OrderTable'

import orderService from '../../services/orderService'

import type {
  Order,
  OrderStatistics,
  OrderPagination,
  OrderStatusFilter,
} from '../../types/order'

import { useAuthStore } from '../../store/authStore'

const PAGE_SIZE = 10

const STATUS_OPTIONS: {
  label: string
  value: OrderStatusFilter
}[] = [
  { label: 'All Orders', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Confirmed', value: 'confirmed' },
  { label: 'Processing', value: 'processing' },
  { label: 'Shipped', value: 'shipped' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Cancelled', value: 'cancelled' },
]

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      'Unable to load orders. Please try again.'
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong.'
}

export default function OrdersPage() {
  const navigate = useNavigate()

  const token = useAuthStore((state) => state.token)

  const [orders, setOrders] = useState<Order[]>([])

  const [stats, setStats] =
    useState<OrderStatistics | null>(null)

  const [pagination, setPagination] =
    useState<OrderPagination | null>(null)

  const [search, setSearch] = useState('')

  const [status, setStatus] =
    useState<OrderStatusFilter>('all')

  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const requestVersion = useRef(0)

  const loadOrders = useCallback(async () => {
    const version = ++requestVersion.current

    if (!token) {
      setOrders([])
      setStats(null)
      setPagination(null)
      setLoading(false)
      return
    }

    const isCurrent = () =>
      version === requestVersion.current &&
      useAuthStore.getState().token === token

    setLoading(true)
    setError('')
    setOrders([])
    setPagination(null)
    setStats(null)

    try {
      const [ordersResponse, statsResponse] =
        await Promise.all([
          orderService.getOrders({
            page,
            limit: PAGE_SIZE,
            ...(status !== 'all'
              ? { status }
              : {}),
          }),

          orderService.getOrderStats(),
        ])

      if (!isCurrent()) return

      if (
        !ordersResponse.success ||
        !statsResponse.success
      ) {
        throw new Error('Unable to load order data.')
      }

      setOrders(ordersResponse.orders)
      setStats(statsResponse.stats)
      setPagination(ordersResponse.pagination)

      const lastPage = Math.max(
        1,
        ordersResponse.pagination.totalPages,
      )

      if (page > lastPage) {
        setPage(lastPage)
      }
    } catch (err) {
      if (!isCurrent()) return

      setOrders([])
      setStats(null)
      setPagination(null)
      setError(getErrorMessage(err))
    } finally {
      if (isCurrent()) {
        setLoading(false)
      }
    }
  }, [page, status, token])

  useEffect(() => {
    void loadOrders()

    return () => {
      requestVersion.current += 1
    }
  }, [loadOrders])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return orders

    return orders.filter((order) => {
      const searchableText = [
        order.orderNumber,
        order.shippingAddress.fullName,
        order.shippingAddress.city,

        ...order.sellerOrders.flatMap(
          (sellerOrder) => [
            sellerOrder.trackingNumber || '',

            ...sellerOrder.items.flatMap(
              (item) => [
                item.name,
                item.sku,
              ],
            ),
          ],
        ),
      ]
        .join(' ')
        .toLowerCase()

      return searchableText.includes(query)
    })
  }, [orders, search])

  const handleStatusChange = (
    value: OrderStatusFilter,
  ) => {
    setStatus(value)
    setPage(1)
  }

  const handleReset = () => {
    setSearch('')
    setStatus('all')
    setPage(1)
  }

  const handleViewOrder = (order: Order) => {
    navigate(`/orders/${order._id}`)
  }

  return (
    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <div className="mb-2 flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShoppingBag size={22} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Order Management
            </h1>

          </div>

          <p className="text-sm text-slate-500">
            Manage customer orders, track deliveries
            and update order statuses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={
              loading ? 'animate-spin' : ''
            }
          />

          Refresh
        </button>

      </div>

      {/* Statistics */}

      <OrderStatsCards
        stats={stats}
        loading={loading}
      />

      {/* Search and Filters */}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <div className="mb-5">

          <h2 className="text-lg font-semibold text-slate-900">
            Customer Orders
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            View and manage your marketplace orders.
          </p>

        </div>

        {/* Status Tabs */}

        <div className="mb-5 flex flex-wrap gap-2">

          {STATUS_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() =>
                handleStatusChange(option.value)
              }
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                status === option.value
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {option.label}

              {stats && (
                <span className="ml-2 opacity-75">
                  {option.value === 'all'
                    ? stats.totalOrders
                    : stats[option.value]}
                </span>
              )}
            </button>
          ))}

        </div>

        {/* Search */}

        <div className="flex flex-col gap-3 md:flex-row">

          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search orders on this page..."
              aria-label="Search orders on this page"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-12 pr-12 text-sm outline-none transition focus:border-slate-500 focus:bg-white"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X size={17} />
              </button>
            )}

          </div>

          <button
            type="button"
            onClick={handleReset}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Reset Filters
          </button>

        </div>

        {search.trim() && (
          <p className="mt-3 text-xs text-slate-500">
            Search applies to orders on the current page.
          </p>
        )}

      </div>

      {/* Error State */}

      {error && !loading && (
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between"
        >

          <div className="flex items-center gap-3">

            <AlertCircle
              size={22}
              className="shrink-0 text-red-600"
            />

            <div>
              <p className="font-semibold text-red-800">
                Unable to load orders
              </p>

              <p className="mt-1 text-sm text-red-600">
                {error}
              </p>
            </div>

          </div>

          <button
            type="button"
            onClick={() => void loadOrders()}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Try Again
          </button>

        </div>
      )}

      {/* Loading State */}

      {loading && (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white">

          <Loader2
            size={36}
            className="animate-spin text-slate-600"
          />

          <p className="mt-4 text-sm font-medium text-slate-500">
            Loading orders...
          </p>

        </div>
      )}

      {/* Order Table */}

      {!loading && !error && (
        <>

          <div className="flex flex-wrap items-center justify-between gap-2">

            <p className="text-sm text-slate-500">
              Showing {filteredOrders.length} of{' '}
              {orders.length} orders on this page
            </p>

            <p className="text-sm text-slate-500">
              Total matching status:{' '}
              {pagination?.totalOrders ?? 0}
            </p>

          </div>

          <OrderTable
            orders={filteredOrders}
            onView={handleViewOrder}
          />

          {/* Pagination */}

          {pagination &&
            pagination.totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">

                <p className="text-sm text-slate-500">
                  Page {pagination.currentPage} of{' '}
                  {pagination.totalPages}
                </p>

                <div className="flex items-center gap-3">

                  <button
                    type="button"
                    disabled={
                      !pagination.hasPreviousPage ||
                      loading
                    }
                    onClick={() =>
                      setPage((previous) =>
                        Math.max(1, previous - 1),
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={17} />
                    Previous
                  </button>

                  <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-slate-900 px-2 text-sm font-semibold text-white">
                    {pagination.currentPage}
                  </span>

                  <button
                    type="button"
                    disabled={
                      !pagination.hasNextPage ||
                      loading
                    }
                    onClick={() =>
                      setPage(
                        (previous) => previous + 1,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                    <ChevronRight size={17} />
                  </button>

                </div>

              </div>
            )}

        </>
      )}

    </div>
  )
}