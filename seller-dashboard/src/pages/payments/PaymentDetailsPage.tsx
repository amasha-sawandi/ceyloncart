import {
  useEffect,
  useState,
} from 'react'

import {
  useNavigate,
  useParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  RefreshCw,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Receipt,
  Package,
  Wallet,
  CalendarDays,
  Loader2,
  AlertCircle,
  Info,
} from 'lucide-react'

import axios from 'axios'

import paymentService from '../../services/paymentService'

import PaymentStatusBadge from '../../components/payments/PaymentStatusBadge'

import { useAuthStore } from '../../store/authStore'

import type {
  SellerPayment,
} from '../../types/payment'

import {
  formatPaymentCurrency,
  formatPaymentDate,
  formatPaymentMethod,
  formatPaymentGateway,
} from '../../utils/paymentUtils'

interface DetailRowProps {
  label: string
  value: string
}

function DetailRow({
  label,
  value,
}: DetailRowProps) {
  return (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-3 last:border-b-0 sm:flex-row sm:items-start sm:justify-between">
      <span className="text-sm text-slate-500">
        {label}
      </span>

      <span className="break-all text-sm font-medium text-slate-800 sm:max-w-[65%] sm:text-right">
        {value}
      </span>
    </div>
  )
}

export default function PaymentDetailsPage() {
  const { id } = useParams<{ id: string }>()

  const token = useAuthStore(
    (state) => state.token,
  )

  return (
    <PaymentDetailsContent
      key={`${token ?? 'anonymous'}:${id ?? ''}`}
      id={id}
      token={token}
    />
  )
}

function PaymentDetailsContent({
  id,
  token,
}: {
  id?: string
  token: string | null
}) {
  const navigate = useNavigate()

  const [payment, setPayment] =
    useState<SellerPayment | null>(null)

  const [isLoading, setIsLoading] =
    useState(true)

  const [error, setError] = useState('')

  const [refreshKey, setRefreshKey] =
    useState(0)

  useEffect(() => {
    let active = true

    const loadPayment = async () => {
      setIsLoading(true)
      setError('')
      setPayment(null)

      try {
        if (!token) {
          throw new Error(
            'Please sign in again.',
          )
        }

        if (!id) {
          throw new Error(
            'Invalid payment ID.',
          )
        }

        const response =
          await paymentService.getSellerPaymentById(
            id,
          )

        if (!active) return

        if (
          useAuthStore.getState().token !== token
        ) {
          return
        }

        if (
          !response.success ||
          !response.payment
        ) {
          throw new Error(
            response.message ||
              'Payment record not found.',
          )
        }

        setPayment(response.payment)
      } catch (err) {
        if (!active) return

        if (
          useAuthStore.getState().token !== token
        ) {
          return
        }

        setPayment(null)

        if (axios.isAxiosError(err)) {
          setError(
            err.response?.data?.message ||
              'Unable to load payment details.',
          )
        } else if (err instanceof Error) {
          setError(err.message)
        } else {
          setError(
            'Something went wrong.',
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

    void loadPayment()

    return () => {
      active = false
    }
  }, [id, token, refreshKey])

  const handleRefresh = () => {
    setRefreshKey(
      (previous) => previous + 1,
    )
  }

  const isCollected = Boolean(
    payment?.verified &&
      [
        'paid',
        'partially_refunded',
        'refunded',
      ].includes(payment.status),
  )

  const grossCollected =
    payment && isCollected
      ? payment.amount
      : 0

  const totalRefunded =
    payment && isCollected
      ? payment.refundedAmount ?? 0
      : 0

  const netCollected =
    grossCollected - totalRefunded

  return (
    <div className="space-y-6">
      {/* Navigation */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/payments')}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={17} />

          Back to Payments
        </button>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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

      {/* Loading State */}

      {isLoading && (
        <div className="flex min-h-80 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center gap-3 text-slate-500">
            <Loader2
              size={24}
              className="animate-spin"
            />

            Loading payment details...
          </div>
        </div>
      )}

      {/* Error State */}

      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              size={23}
              className="shrink-0 text-red-600"
            />

            <div>
              <h3 className="font-semibold text-red-800">
                Unable to load payment
              </h3>

              <p className="mt-2 text-sm text-red-700">
                {error}
              </p>

              <button
                type="button"
                onClick={handleRefresh}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Content */}

      {!isLoading && !error && payment && (
        <>
          {/* Page Header */}

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Payment Details
            </h1>

            <p className="mt-2 break-all text-sm text-slate-500">
              {payment.paymentReference}
            </p>
          </div>

          {/* Payment Overview */}

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
                  <CreditCard size={18} />

                  Payment Amount
                </div>

                <h2 className="break-words text-3xl font-bold text-slate-900">
                  {formatPaymentCurrency(
                    payment.amount,
                  )}
                </h2>

                <div className="mt-4">
                  {payment.verified ? (
                    <div className="flex items-center gap-2 text-sm font-medium text-emerald-600">
                      <ShieldCheck size={19} />

                      Verified Payment
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-sm font-medium text-amber-600">
                      <ShieldAlert size={19} />

                      Unverified Payment
                    </div>
                  )}
                </div>
              </div>

              <PaymentStatusBadge
                status={payment.status}
              />
            </div>
          </div>

          {/* Information Cards */}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Transaction Information */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-slate-100 p-3">
                  <Receipt
                    size={22}
                    className="text-slate-700"
                  />
                </div>

                <h2 className="text-lg font-semibold text-slate-900">
                  Transaction Information
                </h2>
              </div>

              <DetailRow
                label="Payment Reference"
                value={payment.paymentReference}
              />

              <DetailRow
                label="Payment ID"
                value={payment._id}
              />

              <DetailRow
                label="Payment Method"
                value={formatPaymentMethod(
                  payment.paymentMethod,
                )}
              />

              <DetailRow
                label="Payment Gateway"
                value={formatPaymentGateway(
                  payment.paymentGateway,
                )}
              />

              <DetailRow
                label="Currency"
                value={payment.currency}
              />

              <DetailRow
                label="Verification"
                value={
                  payment.verified
                    ? 'Verified'
                    : 'Unverified'
                }
              />
            </section>

            {/* Order Information */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-blue-100 p-3">
                  <Package
                    size={22}
                    className="text-blue-600"
                  />
                </div>

                <h2 className="text-lg font-semibold text-slate-900">
                  Order Information
                </h2>
              </div>

              <DetailRow
                label="Order Number"
                value={
                  payment.order?.orderNumber ??
                  '—'
                }
              />

              <DetailRow
                label="Order ID"
                value={
                  payment.order?._id ?? '—'
                }
              />

              <DetailRow
                label="Seller Order ID"
                value={payment.sellerOrder}
              />

              <DetailRow
                label="Seller Order Status"
                value={
                  payment.order?.status
                    ?.replaceAll('_', ' ') ??
                  '—'
                }
              />

              <DetailRow
                label="Customer Name"
                value={
                  payment.customerName || '—'
                }
              />

              {payment.order?._id && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/orders/${payment.order._id}`,
                    )
                  }
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700"
                >
                  <Package size={16} />

                  View Order Details
                </button>
              )}
            </section>

            {/* Payment Timeline */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-indigo-100 p-3">
                  <CalendarDays
                    size={22}
                    className="text-indigo-600"
                  />
                </div>

                <h2 className="text-lg font-semibold text-slate-900">
                  Payment Timeline
                </h2>
              </div>

              <DetailRow
                label="Payment Created"
                value={formatPaymentDate(
                  payment.createdAt,
                )}
              />

              <DetailRow
                label="Payment Paid At"
                value={formatPaymentDate(
                  payment.paidAt,
                )}
              />

              <DetailRow
                label="Verified At"
                value={formatPaymentDate(
                  payment.verifiedAt,
                )}
              />

              <DetailRow
                label="Last Updated"
                value={formatPaymentDate(
                  payment.updatedAt,
                )}
              />
            </section>

            {/* Payment Summary */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-100 p-3">
                  <Wallet
                    size={22}
                    className="text-emerald-600"
                  />
                </div>

                <h2 className="text-lg font-semibold text-slate-900">
                  Payment Summary
                </h2>
              </div>

              <DetailRow
                label="Original Payment Amount"
                value={formatPaymentCurrency(
                  payment.amount,
                )}
              />

              <DetailRow
                label="Gross Collected"
                value={formatPaymentCurrency(
                  grossCollected,
                )}
              />

              <DetailRow
                label="Recorded Refunded Amount"
                value={formatPaymentCurrency(
                  payment.refundedAmount ?? 0,
                )}
              />

              <DetailRow
                label="Refunds Against Collection"
                value={formatPaymentCurrency(
                  totalRefunded,
                )}
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                <span className="font-semibold text-slate-800">
                  Net Collected
                </span>

                <span className="text-xl font-bold text-slate-900">
                  {formatPaymentCurrency(
                    netCollected,
                  )}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                Net collected represents verified
                collections minus applicable
                refunds. It is not a seller
                payout or withdrawal balance.
              </p>
            </section>
          </div>

          {/* Administration Notice */}

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <Info
              size={20}
              className="mt-0.5 shrink-0 text-blue-600"
            />

            <div>
              <h3 className="text-sm font-semibold text-blue-800">
                Payment Administration
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-blue-700">
                Payment records are read-only for
                sellers. COD payment verification
                and refund processing are managed
                by the CeylonCart administration
                team.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}