import { useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'

import {
  ArrowLeft,
  RefreshCw,
  LoaderCircle,
  Package,
  User,
  MapPin,
  CreditCard,
  Truck,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import orderService from '../../services/orderService'
import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import { formatCurrency } from '../../components/orders/OrderStatsCards'
import { useAuthStore } from '../../store/authStore'

import type {
  Order,
  SellerOrder,
} from '../../types/order'

function formatDate(value?: string) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-GB', {
    timeZone: 'Asia/Colombo',
  })
}

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ||
      'Unable to connect to the server.'
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

function OrderDetailsContent({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const [cancelTarget, setCancelTarget] =
    useState<SellerOrder | null>(null)

  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const mutationLock = useRef(false)

  useEffect(() => {
    let active = true

    async function loadOrder() {
      setLoading(true)
      setError('')

      try {
        const response =
          await orderService.getOrderById(id)

        if (!response.success || !response.order) {
          throw new Error(
            response.message || 'Order not found.'
          )
        }

        if (active) setOrder(response.order)

      } catch (error) {
        if (active) {
          setOrder(null)
          setError(getErrorMessage(error))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadOrder()

    return () => {
      active = false
    }
  }, [id, refreshKey])

  function canCancel(sellerOrder: SellerOrder) {
    return (
      order?.paymentMethod === 'cod' &&
      order.paymentStatus === 'pending' &&
      ['pending', 'confirmed', 'processing'].includes(
        sellerOrder.status
      )
    )
  }

  async function confirmCancellation() {
    if (
      !order ||
      !cancelTarget ||
      !canCancel(cancelTarget) ||
      mutationLock.current
    ) return

    if (!reason.trim() || reason.trim().length > 500) {
      setError('Enter a valid cancellation reason.')
      return
    }

    const token = useAuthStore.getState().token

    mutationLock.current = true
    setBusy(true)
    setError('')
    setSuccess('')

    try {
      const response =
        await orderService.cancelSellerOrder(
          order._id,
          cancelTarget._id,
          reason
        )

      if (!response.success) {
        throw new Error(
          response.message || 'Cancellation failed.'
        )
      }

      if (useAuthStore.getState().token !== token) return

      setSuccess(
        response.message || 'Seller order cancelled successfully.'
      )

      setCancelTarget(null)
      setReason('')
      setRefreshKey((value) => value + 1)

    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getErrorMessage(error))
      }
    } finally {
      mutationLock.current = false
      setBusy(false)
    }
  }

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <LoaderCircle
          size={36}
          className="animate-spin text-slate-600"
        />
      </div>
    )
  }

  if (!order) {
    return (
      <div className={cardClass}>
        <AlertCircle size={32} className="mb-3 text-red-500" />

        <h2 className="text-lg font-bold">
          Unable to load order
        </h2>

        <p className="my-3 text-sm text-slate-500">
          {error}
        </p>

        <Link to="/orders" className="text-sm font-semibold text-blue-600">
          Back to Orders
        </Link>

        <button
          onClick={() => setRefreshKey((value) => value + 1)}
          className="ml-4 text-sm font-semibold"
        >
          Retry
        </button>
      </div>
    )
  }

  const customer =
    typeof order.customer === 'object'
      ? order.customer
      : null

  const address = order.shippingAddress

  return (
    <div className="space-y-6">

      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={18} />
        Back to Orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Order Details
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {order.orderNumber}
          </p>
        </div>

        <button
          disabled={busy}
          onClick={() => setRefreshKey((value) => value + 1)}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      <div className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">
              Order Number
            </p>

            <h2 className="mt-1 break-all text-xl font-bold">
              {order.orderNumber}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>

          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">

        <div className={cardClass}>
          <div className="mb-4 flex items-center gap-2 font-semibold">
            <User size={20} />
            Customer Information
          </div>

          <div className="space-y-2 break-words text-sm text-slate-600">
            <p className="font-semibold text-slate-900">
              {customer?.name || address.fullName}
            </p>

            <p>{customer?.email || 'Email unavailable'}</p>
            <p>{customer?.phone || address.phone}</p>
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-4 flex items-center gap-2 font-semibold">
            <MapPin size={20} />
            Shipping Address
          </div>

          <div className="space-y-1 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">
              {address.fullName}
            </p>

            <p>{address.phone}</p>
            <p>{address.addressLine1}</p>

            {address.addressLine2 && (
              <p>{address.addressLine2}</p>
            )}

            <p>{address.city}, {address.district}</p>
            <p>{address.postalCode}, {address.country}</p>
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-4 flex items-center gap-2 font-semibold">
            <CreditCard size={20} />
            Payment Information
          </div>

          <p className="mb-3 text-sm text-slate-600">
            {order.paymentMethod === 'cod'
              ? 'Cash on Delivery'
              : 'Card Payment'}
          </p>

          <OrderStatusBadge status={order.paymentStatus} />

          <p className="mt-4 text-sm text-slate-500">
            Original Order Total
          </p>

          <p className="mt-1 text-xl font-bold">
            {formatCurrency(order.totalAmount)}
          </p>
        </div>

      </div>

      <h2 className="text-lg font-bold">
        Seller Orders ({order.sellerOrders.length})
      </h2>

      {order.sellerOrders.map((sellerOrder) => {
        const seller =
          typeof sellerOrder.seller === 'object'
            ? sellerOrder.seller
            : null

        return (
          <div key={sellerOrder._id} className={cardClass}>

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-sm text-slate-500">
                  Seller
                </p>

                <h3 className="font-bold">
                  {seller?.name || 'Seller'}
                </h3>

                <p className="break-all text-xs text-slate-500">
                  {seller?.email ||
                    (typeof sellerOrder.seller === 'string'
                      ? sellerOrder.seller
                      : '')}
                </p>
              </div>

              <OrderStatusBadge status={sellerOrder.status} />
            </div>

            <div className="divide-y divide-slate-100">

              {sellerOrder.items.map((item) => (
                <div
                  key={item._id}
                  className="flex flex-wrap items-center gap-4 py-4"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-16 w-16 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                      <Package size={26} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-slate-900">
                      {item.name}
                    </h4>

                    <p className="mt-1 text-xs text-slate-500">
                      SKU: {item.sku}
                    </p>

                    <p className="mt-1 text-sm text-slate-600">
                      {formatCurrency(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>

                  <p className="font-semibold">
                    {formatCurrency(item.totalPrice)}
                  </p>
                </div>
              ))}

            </div>

            <div className="grid gap-5 border-t border-slate-100 pt-5 md:grid-cols-2">

              <div className="rounded-xl bg-slate-50 p-4">
                <h4 className="mb-3 flex items-center gap-2 font-semibold">
                  <Truck size={18} />
                  Delivery Tracking
                </h4>

                <div className="space-y-2 text-sm text-slate-600">
                  <p>
                    Tracking Number: {sellerOrder.trackingNumber || 'Not assigned'}
                  </p>

                  <p>Shipped: {formatDate(sellerOrder.shippedAt)}</p>
                  <p>Delivered: {formatDate(sellerOrder.deliveredAt)}</p>

                  {sellerOrder.cancelledAt && (
                    <p>Cancelled: {formatDate(sellerOrder.cancelledAt)}</p>
                  )}

                  {sellerOrder.cancellationReason && (
                    <p className="break-words text-red-600">
                      Reason: {sellerOrder.cancellationReason}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm">

                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Subtotal</span>
                  <span>{formatCurrency(sellerOrder.subtotal)}</span>
                </div>

                <div className="flex justify-between gap-3">
                  <span className="text-slate-500">Shipping Fee</span>
                  <span>{formatCurrency(sellerOrder.shippingFee)}</span>
                </div>

                <div className="flex justify-between gap-3 border-t border-slate-200 pt-3 font-bold">
                  <span>Seller Order Total</span>
                  <span>{formatCurrency(sellerOrder.totalAmount)}</span>
                </div>

              </div>

            </div>

            {canCancel(sellerOrder) && (
              <div className="mt-5 flex justify-end">
                <button
                  disabled={busy}
                  onClick={() => {
                    setCancelTarget(sellerOrder)
                    setReason('')
                    setError('')
                  }}
                  className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Cancel Seller Order
                </button>
              </div>
            )}

          </div>
        )
      })}

      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >

            <h2 id="cancel-title" className="text-xl font-bold">
              Cancel Seller Order
            </h2>

            <p className="mt-3 text-sm text-slate-500">
              This will cancel the selected seller order
              and restore its product stock.
              This action cannot be undone.
            </p>

            <label className="mt-5 block text-sm font-semibold">
              Cancellation Reason
            </label>

            <textarea
              rows={4}
              maxLength={500}
              disabled={busy}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Enter cancellation reason..."
              className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-slate-500"
            />

            <p className="text-right text-xs text-slate-400">
              {reason.length}/500
            </p>

            {error && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-3">

              <button
                disabled={busy}
                onClick={() => {
                  setCancelTarget(null)
                  setReason('')
                  setError('')
                }}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium"
              >
                Go Back
              </button>

              <button
                disabled={busy || !reason.trim()}
                onClick={() => void confirmCancellation()}
                className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const token = useAuthStore((state) => state.token)

  if (!id || !token) return null

  return (
    <OrderDetailsContent
      key={`${token}:${id}`}
      id={id}
    />
  )
}
