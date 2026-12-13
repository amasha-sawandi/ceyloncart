import { useEffect, useState } from 'react'
import axios from 'axios'

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react'

import OrderStatsCards from '../../components/orders/OrderStatsCards'
import OrderTable from '../../components/orders/OrderTable'
import orderService from '../../services/orderService'
import { useAuthStore } from '../../store/authStore'

import type {
  Order,
  OrderStats,
  OrderPagination,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
} from '../../types/order'

const orderStatuses: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'partially_shipped',
  'shipped',
  'partially_delivered',
  'delivered',
  'partially_cancelled',
  'cancelled',
  'completed',
]

const paymentStatuses: PaymentStatus[] = [
  'pending',
  'paid',
  'failed',
  'partially_refunded',
  'refunded',
]

function OrdersContent() {
  const [orders, setOrders] = useState<Order[]>([])
  const [stats, setStats] = useState<OrderStats | null>(null)
  const [pagination, setPagination] = useState<OrderPagination | null>(null)

  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<OrderStatus | 'all'>('all')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | 'all'>('all')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | 'all'>('all')

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true

    async function loadOrders() {
      setIsLoading(true)
      setError('')

      try {
        const [ordersResponse, statsResponse] = await Promise.all([
          orderService.getOrders({
            search: query || undefined,
            status: status === 'all' ? undefined : status,
            paymentStatus: paymentStatus === 'all' ? undefined : paymentStatus,
            paymentMethod: paymentMethod === 'all' ? undefined : paymentMethod,
            page,
            limit,
          }),
          orderService.getOrderStats(),
        ])

        if (!active) return

        if (!ordersResponse.success || !statsResponse.success) {
          throw new Error('Unable to load order information.')
        }

        setOrders(ordersResponse.orders)
        setPagination(ordersResponse.pagination)
        setStats(statsResponse.stats)

      } catch (error) {
        if (!active) return

        setOrders([])
        setPagination(null)
        setStats(null)

        setError(
          axios.isAxiosError(error)
            ? error.response?.data?.message || 'Unable to connect to the server.'
            : error instanceof Error
              ? error.message
              : 'Something went wrong.'
        )
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadOrders()

    return () => {
      active = false
    }
  }, [
    query,
    status,
    paymentStatus,
    paymentMethod,
    page,
    limit,
    refreshKey,
  ])

  function resetFilters() {
    setSearch('')
    setQuery('')
    setStatus('all')
    setPaymentStatus('all')
    setPaymentMethod('all')
    setPage(1)
    setLimit(10)
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500'

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Order Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor marketplace orders and delivery progress.
          </p>
        </div>

        <button
          disabled={isLoading}
          onClick={() => setRefreshKey((value) => value + 1)}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <OrderStatsCards stats={stats} isLoading={isLoading} />

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">
          Search & Filter Orders
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">

          <div className="relative">
            <Search size={18} className="absolute left-3 top-3.5 text-slate-400" />

            <input
              type="search"
              aria-label="Search orders"
              placeholder="Search orders..."
              maxLength={100}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            aria-label="Order status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as OrderStatus | 'all')
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="all">All Order Statuses</option>
            {orderStatuses.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll('_', ' ')}
              </option>
            ))}
          </select>

          <select
            aria-label="Payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value as PaymentStatus | 'all')
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="all">All Payment Statuses</option>
            {paymentStatuses.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll('_', ' ')}
              </option>
            ))}
          </select>

          <select
            aria-label="Payment method"
            value={paymentMethod}
            onChange={(event) => {
              setPaymentMethod(event.target.value as PaymentMethod | 'all')
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="all">All Payment Methods</option>
            <option value="cod">Cash on Delivery</option>
            <option value="card">Card Payment</option>
          </select>

          <button
            onClick={resetFilters}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>

        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">All Orders</h2>
        <span className="text-sm text-slate-500">
          {pagination?.totalOrders ?? '—'} orders found
        </span>
      </div>

      <OrderTable orders={orders} isLoading={isLoading} />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">Rows per page:</span>

          <select
            aria-label="Rows per page"
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value))
              setPage(1)
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="flex items-center gap-3">

          <button
            aria-label="Previous page"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
          >
            <ChevronLeft size={18} />
          </button>

          <span className="text-sm text-slate-600">
            Page {page} of {Math.max(1, pagination?.totalPages ?? 1)}
          </span>

          <button
            aria-label="Next page"
            disabled={!pagination?.hasNextPage || isLoading}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
          >
            <ChevronRight size={18} />
          </button>

        </div>
      </div>
    </div>
  )
}

export default function OrdersPage() {
  const token = useAuthStore((state) => state.token)

  return token
    ? <OrdersContent key={token} />
    : null
}
