import { useEffect, useState } from 'react'

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from 'lucide-react'

import PaymentStatsCards from '../../components/payments/PaymentStatsCards'
import PaymentTable from '../../components/payments/PaymentTable'
import paymentService from '../../services/paymentService'
import { useAuthStore } from '../../store/authStore'

import {
  formatStatus,
  getPaymentError,
} from '../../utils/paymentUtils'

import type {
  Payment,
  PaymentStats,
  PaymentPagination,
  PaymentStatus,
  PaymentMethod,
  PaymentGateway,
} from '../../types/payment'

const statuses: PaymentStatus[] = [
  'pending',
  'processing',
  'paid',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
  'chargedback',
]

function PaymentsContent() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [stats, setStats] = useState<PaymentStats | null>(null)
  const [pagination, setPagination] =
    useState<PaymentPagination | null>(null)

  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  const [status, setStatus] =
    useState<PaymentStatus | 'all'>('all')

  const [method, setMethod] =
    useState<PaymentMethod | 'all'>('all')

  const [gateway, setGateway] =
    useState<PaymentGateway | 'all'>('all')

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)

  const [loading, setLoading] = useState(true)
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

    async function loadPayments() {
      setLoading(true)
      setError('')

      try {
        const [list, summary] = await Promise.all([
          paymentService.getPayments({
            search: query || undefined,
            status: status === 'all' ? undefined : status,
            paymentMethod: method === 'all' ? undefined : method,
            paymentGateway: gateway === 'all' ? undefined : gateway,
            page,
            limit,
          }),
          paymentService.getPaymentStats(),
        ])

        if (!active) return

        if (!list.success || !summary.success) {
          throw new Error('Unable to load payments.')
        }

        setPayments(list.payments)
        setPagination(list.pagination)
        setStats(summary.stats)

      } catch (error) {
        if (!active) return

        setPayments([])
        setStats(null)
        setPagination(null)
        setError(getPaymentError(error))

      } finally {
        if (active) setLoading(false)
      }
    }

    void loadPayments()

    return () => {
      active = false
    }
  }, [
    query,
    status,
    method,
    gateway,
    page,
    limit,
    refreshKey,
  ])

  function resetFilters() {
    setSearch('')
    setQuery('')
    setStatus('all')
    setMethod('all')
    setGateway('all')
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
            Payment Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor transactions, verify COD payments and manage refunds.
          </p>
        </div>

        <button
          disabled={loading}
          onClick={() => setRefreshKey((value) => value + 1)}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      <PaymentStatsCards
        stats={stats}
        isLoading={loading}
      />

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="mb-4 font-semibold">
          Search & Filter Payments
        </h2>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search payment references"
              placeholder="Payment reference..."
              maxLength={100}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${inputClass} pl-10`}
            />
          </div>

          <select
            aria-label="Payment status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as PaymentStatus | 'all')
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="all">All Statuses</option>

            {statuses.map((item) => (
              <option key={item} value={item}>
                {formatStatus(item)}
              </option>
            ))}
          </select>

          <select
            aria-label="Payment method"
            value={method}
            onChange={(event) => {
              setMethod(event.target.value as PaymentMethod | 'all')
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="all">All Methods</option>
            <option value="cod">Cash on Delivery</option>
            <option value="card">Card Payment</option>
          </select>

          <select
            aria-label="Payment gateway"
            value={gateway}
            onChange={(event) => {
              setGateway(event.target.value as PaymentGateway | 'all')
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="all">All Gateways</option>
            <option value="manual">Manual</option>
            <option value="payhere">PayHere</option>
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
        <h2 className="text-lg font-semibold">
          All Payments
        </h2>

        <span className="text-sm text-slate-500">
          {pagination?.totalPayments ?? '—'} payments found
        </span>
      </div>

      <PaymentTable
        payments={payments}
        isLoading={loading}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">
            Rows per page:
          </span>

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
            disabled={page <= 1 || loading}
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
            disabled={!pagination?.hasNextPage || loading}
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

export default function PaymentsPage() {
  const token = useAuthStore((state) => state.token)

  return token
    ? <PaymentsContent key={token} />
    : null
}
