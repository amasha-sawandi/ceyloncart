import {
  useEffect,
  useState,
} from 'react'

import { useNavigate } from 'react-router-dom'

import {
  CreditCard,
  Search,
  RefreshCw,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Info,
} from 'lucide-react'

import axios from 'axios'

import paymentService from '../../services/paymentService'

import PaymentStatsCards from '../../components/payments/PaymentStatsCards'
import PaymentTable from '../../components/payments/PaymentTable'

import { useAuthStore } from '../../store/authStore'

import type {
  SellerPayment,
  SellerPaymentStats,
  PaymentStatus,
  PaymentPagination,
} from '../../types/payment'

import {
  PAYMENT_STATUSES,
  PAYMENT_STATUS_LABELS,
} from '../../utils/paymentUtils'

export default function PaymentsPage() {
  const token = useAuthStore((state) => state.token)

  return (
    <PaymentsContent
      key={token ?? 'anonymous'}
      token={token}
    />
  )
}

function PaymentsContent({
  token,
}: {
  token: string | null
}) {
  const navigate = useNavigate()

  const [payments, setPayments] = useState<
    SellerPayment[]
  >([])

  const [stats, setStats] =
    useState<SellerPaymentStats | null>(null)

  const [pagination, setPagination] =
    useState<PaymentPagination | null>(null)

  const [isLoading, setIsLoading] = useState(true)

  const [error, setError] = useState('')

  const [searchInput, setSearchInput] = useState('')

  const [search, setSearch] = useState('')

  const [status, setStatus] = useState<
    PaymentStatus | 'all'
  >('all')

  const [page, setPage] = useState(1)

  const [limit, setLimit] = useState(10)

  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setPage(1)
      setSearch(searchInput.trim())
    }, 400)

    return () => window.clearTimeout(timeout)
  }, [searchInput])

  useEffect(() => {
    let active = true

    const loadPayments = async () => {
      setIsLoading(true)
      setError('')

      try {
        if (!token) {
          throw new Error('Please sign in again.')
        }

        const [paymentsResponse, statsResponse] =
          await Promise.all([
            paymentService.getSellerPayments({
              page,
              limit,
              search,
              status:
                status === 'all'
                  ? undefined
                  : status,
            }),

            paymentService.getSellerPaymentStats(),
          ])

        if (!active) return

        if (
          useAuthStore.getState().token !== token
        ) {
          return
        }

        if (
          !paymentsResponse.success ||
          !statsResponse.success
        ) {
          throw new Error(
            paymentsResponse.message ||
              statsResponse.message ||
              'Unable to load payment records.',
          )
        }

        const nextPagination =
          paymentsResponse.pagination

        const lastPage = Math.max(
          1,
          nextPagination.totalPages,
        )

        if (page > lastPage) {
          setPage(lastPage)
          return
        }

        setPayments(paymentsResponse.payments)

        setPagination(nextPagination)

        setStats(statsResponse.stats)
      } catch (err) {
        if (!active) return

        if (
          useAuthStore.getState().token !== token
        ) {
          return
        }

        setPayments([])
        setStats(null)
        setPagination(null)

        if (axios.isAxiosError(err)) {
          setError(
            err.response?.data?.message ||
              'Unable to connect to the payment service.',
          )
        } else if (err instanceof Error) {
          setError(err.message)
        } else {
          setError(
            'Something went wrong while loading payments.',
          )
        }
      } finally {
        if (
          active &&
          useAuthStore.getState().token === token
        ) {
          setIsLoading(false)
        }
      }
    }

    void loadPayments()

    return () => {
      active = false
    }
  }, [
    token,
    page,
    limit,
    search,
    status,
    refreshKey,
  ])

  const handleRefresh = () => {
    setRefreshKey((previous) => previous + 1)
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatus('all')
    setPage(1)
    setLimit(10)
    setRefreshKey((previous) => previous + 1)
  }

  const handleViewPayment = (
    payment: SellerPayment,
  ) => {
    navigate(`/payments/${payment._id}`)
  }

  const totalPayments =
    pagination?.totalPayments ?? 0

  const currentPage =
    pagination?.currentPage ?? page

  const totalPages = Math.max(
    1,
    pagination?.totalPages ?? 1,
  )

  const startRecord =
    totalPayments === 0
      ? 0
      : (currentPage - 1) * limit + 1

  const endRecord = Math.min(
    currentPage * limit,
    totalPayments,
  )

  return (
    <div className="space-y-6">
      {/* Page Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-xl bg-slate-100 p-3">
              <CreditCard
                size={25}
                className="text-slate-700"
              />
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              Payments
            </h1>
          </div>

          <p className="text-sm text-slate-500">
            Monitor your payment transactions and
            collection records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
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

      {/* Payment Information */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
        <Info
          size={20}
          className="mt-0.5 shrink-0 text-blue-600"
        />

        <div>
          <h3 className="text-sm font-semibold text-blue-800">
            Payment Information
          </h3>

          <p className="mt-1 text-sm leading-relaxed text-blue-700">
            This dashboard currently displays Cash
            on Delivery (COD) payment records for
            your orders. Payment verification and
            refunds are managed by the CeylonCart
            administration team.
          </p>

          <p className="mt-2 text-xs text-blue-700">
            Net collected amounts do not represent
            seller payouts or available withdrawal
            balances.
          </p>
        </div>
      </div>

      {/* Statistics */}

      <PaymentStatsCards
        stats={stats}
        isLoading={isLoading}
      />

      {/* Error Message */}

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-red-600"
            />

            <div>
              <h3 className="text-sm font-semibold text-red-800">
                Unable to load payments
              </h3>

              <p className="mt-1 text-sm text-red-700">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Search and Filters */}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Payment Transactions
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Search and filter your payment records.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          {/* Search */}

          <div className="lg:col-span-2">
            <label
              htmlFor="payment-search"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Search Payments
            </label>

            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                id="payment-search"
                type="text"
                value={searchInput}
                maxLength={100}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                placeholder="Payment reference, order or customer..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>
          </div>

          {/* Status Filter */}

          <div>
            <label
              htmlFor="payment-status"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Payment Status
            </label>

            <select
              id="payment-status"
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value as
                    | PaymentStatus
                    | 'all',
                )

                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-slate-400"
            >
              <option value="all">
                All Statuses
              </option>

              {PAYMENT_STATUSES.map(
                (paymentStatus) => (
                  <option
                    key={paymentStatus}
                    value={paymentStatus}
                  >
                    {
                      PAYMENT_STATUS_LABELS[
                        paymentStatus
                      ]
                    }
                  </option>
                ),
              )}
            </select>
          </div>

          {/* Reset Filters */}

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw size={16} />

              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Payment Table */}

      {!error && (
        <PaymentTable
          payments={payments}
          isLoading={isLoading}
          onView={handleViewPayment}
        />
      )}

      {/* Pagination */}

      {!error && !isLoading && pagination && (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <p className="text-sm text-slate-500">
            Showing{' '}

            <span className="font-semibold text-slate-800">
              {startRecord}
            </span>

            {' '}to{' '}

            <span className="font-semibold text-slate-800">
              {endRecord}
            </span>

            {' '}of{' '}

            <span className="font-semibold text-slate-800">
              {totalPayments}
            </span>

            {' '}payments
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="payments-per-page"
                className="text-xs text-slate-500"
              >
                Rows per page
              </label>

              <select
                id="payments-per-page"
                value={limit}
                onChange={(event) => {
                  setLimit(
                    Number(event.target.value),
                  )

                  setPage(1)
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-700"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            <button
              type="button"
              disabled={
                !pagination.hasPreviousPage ||
                isLoading
              }
              onClick={() =>
                setPage(
                  Math.max(1, currentPage - 1),
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />

              Previous
            </button>

            <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700">
              {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              disabled={
                !pagination.hasNextPage ||
                isLoading
              }
              onClick={() =>
                setPage(
                  Math.min(
                    totalPages,
                    currentPage + 1,
                  ),
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next

              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}