import { useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'

import {
  ArrowLeft,
  RefreshCw,
  LoaderCircle,
  CreditCard,
  User,
  Package,
  ShieldCheck,
} from 'lucide-react'

import type { Payment } from '../../types/payment'

import paymentService from '../../services/paymentService'
import orderService from '../../services/orderService'

import PaymentStatusBadge from '../../components/payments/PaymentStatusBadge'
import RefundManagement from '../../components/payments/RefundManagement'

import { useAuthStore } from '../../store/authStore'

import {
  formatCurrency,
  formatDate,
  formatMethod,
  formatGateway,
  getPaymentError,
} from '../../utils/paymentUtils'

function PaymentDetailsContent({ id }: { id: string }) {
  const [payment, setPayment] = useState<Payment | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)

  const [delivered, setDelivered] = useState(false)
  const [deliveryWarning, setDeliveryWarning] = useState('')

  const [showConfirm, setShowConfirm] = useState(false)
  const [amount, setAmount] = useState('')
  const [received, setReceived] = useState(false)

  const lock = useRef(false)

  function refresh() {
    setRefreshKey((value) => value + 1)
  }

  useEffect(() => {
    let active = true

    async function loadPayment() {
      setLoading(true)
      setError('')
      setDelivered(false)
      setDeliveryWarning('')

      try {
        const response = await paymentService.getPaymentById(id)

        if (!response.success || !response.payment) {
          throw new Error(response.message || 'Payment not found.')
        }

        if (!active) return

        const item = response.payment
        setPayment(item)

        const orderId =
          typeof item.order === 'string'
            ? item.order
            : item.order?._id

        if (
          item.paymentMethod === 'cod' &&
          item.status === 'pending' &&
          orderId &&
          item.sellerOrder
        ) {
          try {
            const result = await orderService.getOrderById(orderId)

            if (!active) return

            if (!result.success || !result.order) {
              throw new Error('Unable to verify delivery.')
            }

            const sellerOrder = result.order.sellerOrders.find(
              (entry) => entry._id === item.sellerOrder
            )

            setDelivered(sellerOrder?.status === 'delivered')

            if (sellerOrder?.status !== 'delivered') {
              setDeliveryWarning(
                'The seller order must be delivered before confirming COD payment.'
              )
            }

          } catch {
            if (active) {
              setDeliveryWarning(
                'Unable to verify delivery. Refresh before confirming payment.'
              )
            }
          }
        }

      } catch (error) {
        if (active) {
          setPayment(null)
          setError(getPaymentError(error))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadPayment()

    return () => {
      active = false
    }
  }, [id, refreshKey])

  async function confirmCOD() {
    if (
      !payment ||
      payment.paymentMethod !== 'cod' ||
      payment.paymentGateway !== 'manual' ||
      payment.status !== 'pending' ||
      !payment.sellerOrder ||
      !delivered ||
      !received ||
      lock.current
    ) return

    const orderId =
      typeof payment.order === 'string'
        ? payment.order
        : payment.order?._id

    if (!orderId) return

    const value = Number(amount)

    if (
      !/^\d+(\.\d{1,2})?$/.test(amount.trim()) ||
      !Number.isFinite(value) ||
      value <= 0 ||
      Math.round(value * 100) !==
        Math.round(payment.amount * 100)
    ) {
      setError('Collected amount must match the payment amount.')
      return
    }

    const token = useAuthStore.getState().token

    lock.current = true
    setBusy(true)
    setError('')
    setSuccess('')

    try {
      const response = await paymentService.confirmCODPayment(
        orderId,
        payment.sellerOrder,
        value
      )

      if (!response.success) {
        throw new Error(response.message || 'Confirmation failed.')
      }

      if (useAuthStore.getState().token !== token) return

      setSuccess(
        response.message || 'COD payment confirmed successfully.'
      )

      setShowConfirm(false)
      setReceived(false)
      refresh()

    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getPaymentError(error))
      }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <LoaderCircle size={36} className="animate-spin text-slate-600" />
      </div>
    )
  }

  if (!payment) {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold">Unable to load payment</h2>

        <p className="text-sm text-red-600">{error}</p>

        <Link to="/payments" className="text-sm font-semibold text-blue-600">
          Back to Payments
        </Link>

        <button
          onClick={refresh}
          className="ml-4 text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    )
  }

  const customer =
    typeof payment.customer === 'object'
      ? payment.customer
      : null

  const order =
    typeof payment.order === 'object'
      ? payment.order
      : null

  const canConfirm =
    payment.paymentMethod === 'cod' &&
    payment.paymentGateway === 'manual' &&
    payment.status === 'pending' &&
    Boolean(payment.sellerOrder) &&
    delivered

  const cardClass =
    'space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

  return (
    <div className="space-y-6">

      <Link
        to="/payments"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600"
      >
        <ArrowLeft size={18} />
        Back to Payments
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Payment Details
          </h1>

          <p className="mt-1 break-all text-sm text-slate-500">
            {payment.paymentReference}
          </p>
        </div>

        <button
          disabled={busy}
          onClick={refresh}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className={cardClass}>

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm text-slate-500">
              Payment Amount
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {formatCurrency(payment.amount)}
            </h2>
          </div>

          <PaymentStatusBadge status={payment.status} />

        </div>

        <p className="text-sm text-slate-500">
          Created: {formatDate(payment.createdAt)}
        </p>

      </div>

      <div className="grid gap-5 lg:grid-cols-3">

        <div className={cardClass}>
          <h3 className="flex items-center gap-2 font-bold">
            <User size={20} />
            Customer
          </h3>

          <p className="font-semibold">
            {customer?.name || 'Unavailable'}
          </p>

          <p className="break-all text-sm text-slate-600">
            {customer?.email || '—'}
          </p>

          <p className="text-sm text-slate-600">
            {customer?.phone || '—'}
          </p>
        </div>

        <div className={cardClass}>
          <h3 className="flex items-center gap-2 font-bold">
            <Package size={20} />
            Related Order
          </h3>

          <p className="break-all text-sm font-semibold">
            {order?.orderNumber || '—'}
          </p>

          {order && (
            <>
              <PaymentStatusBadge status={order.status} />

              <Link
                to={`/orders/${order._id}`}
                className="block text-sm font-semibold text-blue-600"
              >
                View Order Details
              </Link>
            </>
          )}
        </div>

        <div className={cardClass}>
          <h3 className="flex items-center gap-2 font-bold">
            <CreditCard size={20} />
            Payment Information
          </h3>

          <p className="text-sm text-slate-600">
            Method: {formatMethod(payment.paymentMethod)}
          </p>

          <p className="text-sm text-slate-600">
            Gateway: {formatGateway(payment.paymentGateway)}
          </p>

          <p className="break-all text-sm text-slate-600">
            Gateway ID: {payment.gatewayPaymentId || '—'}
          </p>

          {payment.failureReason && (
            <p className="text-sm text-red-600">
              {payment.failureReason}
            </p>
          )}
        </div>

      </div>

      <div className={cardClass}>

        <h3 className="flex items-center gap-2 font-bold">
          <ShieldCheck size={20} />
          Payment Verification
        </h3>

        <p className={`text-sm font-semibold ${
          payment.verified
            ? 'text-emerald-600'
            : 'text-amber-600'
        }`}>
          {payment.verified ? 'Verified' : 'Not Verified'}
        </p>

        <p className="text-sm text-slate-600">
          Verified At: {formatDate(payment.verifiedAt)}
        </p>

        <p className="text-sm text-slate-600">
          Paid At: {formatDate(payment.paidAt)}
        </p>

        {deliveryWarning && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
            {deliveryWarning}
          </p>
        )}

        {canConfirm && (
          <button
            disabled={busy}
            onClick={() => {
              setShowConfirm(true)
              setAmount(payment.amount.toFixed(2))
              setReceived(false)
              setError('')
            }}
            className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            Confirm COD Payment
          </button>
        )}

      </div>

      <RefundManagement
        payment={payment}
        onRefresh={refresh}
      />

      {showConfirm && canConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cod-title"
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >

            <h2 id="cod-title" className="text-xl font-bold">
              Confirm COD Payment
            </h2>

            <p className="text-sm text-slate-600">
              Expected amount: {formatCurrency(payment.amount)}
            </p>

            <label className="block text-sm font-medium">
              Collected Amount (LKR)

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                disabled={busy}
                onChange={(event) => setAmount(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 p-3"
              />
            </label>

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={received}
                disabled={busy}
                onChange={(event) => setReceived(event.target.checked)}
                className="mt-1"
              />

              I confirm that the full COD amount has
              actually been collected.
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3">

              <button
                disabled={busy}
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={busy || !received}
                onClick={() => void confirmCOD()}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Confirming...' : 'Confirm Payment'}
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  )
}

export default function PaymentDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const token = useAuthStore((state) => state.token)

  if (!id || !token) return null

  return (
    <PaymentDetailsContent
      key={`${token}:${id}`}
      id={id}
    />
  )
}
