import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  useNavigate,
  useParams,
} from 'react-router-dom'

import {
  ArrowLeft,
  RefreshCw,
  Package,
  MapPin,
  User,
  CreditCard,
  Loader2,
  AlertCircle,
} from 'lucide-react'

import axios from 'axios'

import orderService from '../../services/orderService'

import { useAuthStore } from '../../store/authStore'

import OrderStatusBadge from '../../components/orders/OrderStatusBadge'
import PaymentStatusBadge from '../../components/orders/PaymentStatusBadge'
import OrderStatusTimeline from '../../components/orders/OrderStatusTimeline'

import type {
  Order,
  SellerOrder,
} from '../../types/order'

import {
  formatCurrency,
  formatOrderDate,
  getNextOrderStatus,
  canUpdateOrder,
  canCancelOrder,
  ORDER_STATUS_LABELS,
} from '../../utils/orderUtils'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      'Request failed. Please try again.'
    )
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

const panel =
  'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm'

export default function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>()

  const navigate = useNavigate()

  const token = useAuthStore((state) => state.token)

  const [order, setOrder] = useState<Order | null>(null)

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')

  const [success, setSuccess] = useState('')

  const [trackingNumber, setTrackingNumber] =
    useState('')

  const [reason, setReason] = useState('')

  const [cancelId, setCancelId] =
    useState<string | null>(null)

  const [updateId, setUpdateId] =
    useState<string | null>(null)

  const [loadedKey, setLoadedKey] = useState('')

  const requestVersion = useRef(0)

  const mutationLock = useRef(false)

  const sessionKey = `${token || ''}:${id || ''}`

  const loadOrder = useCallback(async () => {
    const version = ++requestVersion.current

    setLoading(true)
    setError('')
    setOrder(null)
    setLoadedKey('')
    setCancelId(null)
    setUpdateId(null)
    setTrackingNumber('')
    setReason('')

    if (!id || !token) {
      setError('Order or session is unavailable.')
      setLoading(false)
      return
    }

    const isCurrent = () =>
      version === requestVersion.current &&
      useAuthStore.getState().token === token

    try {
      const response =
        await orderService.getOrderById(id)

      if (!isCurrent()) return

      if (!response.success || !response.order) {
        throw new Error('Order not found.')
      }

      setOrder(response.order)
      setLoadedKey(sessionKey)
    } catch (err) {
      if (isCurrent()) {
        setError(getErrorMessage(err))
      }
    } finally {
      if (isCurrent()) {
        setLoading(false)
      }
    }
  }, [id, token, sessionKey])

  useEffect(() => {
    setSuccess('')
    setSaving(false)

    void loadOrder()

    return () => {
      requestVersion.current += 1
    }
  }, [loadOrder])

  const handleUpdate = async (
    sellerOrder: SellerOrder,
  ) => {
    if (
      !order ||
      !token ||
      loadedKey !== sessionKey ||
      useAuthStore.getState().token !== token ||
      mutationLock.current ||
      !canUpdateOrder(order, sellerOrder)
    ) {
      return
    }

    const nextStatus = getNextOrderStatus(
      sellerOrder.status,
    )

    if (!nextStatus) return

    const tracking = trackingNumber.trim()

    if (
      nextStatus === 'shipped' &&
      (!tracking || tracking.length > 100)
    ) {
      setError('Enter a valid tracking number.')
      return
    }

    const version = requestVersion.current

    const isCurrent = () =>
      version === requestVersion.current &&
      useAuthStore.getState().token === token

    mutationLock.current = true

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response =
        await orderService.updateOrderStatus(
          order._id,
          sellerOrder._id,
          {
            status: nextStatus,

            ...(nextStatus === 'shipped'
              ? { trackingNumber: tracking }
              : {}),
          },
        )

      if (!isCurrent()) return

      if (!response.success || !response.order) {
        throw new Error('Unable to update order.')
      }

      setOrder(response.order)

      setTrackingNumber('')
      setUpdateId(null)

      setSuccess(
        `Order status updated to ${ORDER_STATUS_LABELS[nextStatus]}.`,
      )
    } catch (err) {
      if (isCurrent()) {
        setError(
          `${getErrorMessage(err)} Refresh the order before retrying.`,
        )

        setLoadedKey('')
        setOrder(null)
      }
    } finally {
      mutationLock.current = false

      if (isCurrent()) {
        setSaving(false)
      }
    }
  }

  const handleCancel = async (
    sellerOrder: SellerOrder,
  ) => {
    if (
      !order ||
      !token ||
      loadedKey !== sessionKey ||
      useAuthStore.getState().token !== token ||
      mutationLock.current ||
      !canCancelOrder(order, sellerOrder)
    ) {
      return
    }

    const cancellationReason = reason.trim()

    if (
      !cancellationReason ||
      cancellationReason.length > 500
    ) {
      setError('Enter a valid cancellation reason.')
      return
    }

    const version = requestVersion.current

    const isCurrent = () =>
      version === requestVersion.current &&
      useAuthStore.getState().token === token

    mutationLock.current = true

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const response =
        await orderService.cancelOrder(
          order._id,
          sellerOrder._id,
          {
            reason: cancellationReason,
          },
        )

      if (!isCurrent()) return

      if (!response.success || !response.order) {
        throw new Error('Unable to cancel order.')
      }

      setOrder(response.order)

      setCancelId(null)
      setReason('')

      setSuccess('Order cancelled successfully.')
    } catch (err) {
      if (isCurrent()) {
        setError(
          `${getErrorMessage(err)} Refresh the order before retrying.`,
        )

        setLoadedKey('')
        setOrder(null)
      }
    } finally {
      mutationLock.current = false

      if (isCurrent()) {
        setSaving(false)
      }
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center">

        <Loader2
          size={36}
          className="animate-spin text-slate-600"
        />

        <p className="mt-4 text-sm text-slate-500">
          Loading order details...
        </p>

      </div>
    )
  }

  if (!order || loadedKey !== sessionKey) {
    return (
      <div className={panel}>

        <AlertCircle
          size={32}
          className="mb-4 text-red-500"
        />

        <h2 className="text-lg font-semibold">
          Unable to load order
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {error || 'Order details are unavailable.'}
        </p>

        <div className="mt-5 flex gap-3">

          <button
            onClick={() => navigate('/orders')}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Back to Orders
          </button>

          <button
            onClick={() => void loadOrder()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white"
          >
            Try Again
          </button>

        </div>

      </div>
    )
  }

  const address = order.shippingAddress

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <button
          type="button"
          disabled={saving}
          onClick={() => navigate('/orders')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-50"
        >
          <ArrowLeft size={18} />
          Back to Orders
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setSuccess('')
            void loadOrder()
          }}
          className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2 text-sm disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>

      </div>

      <div className={panel}>

        <p className="text-sm text-slate-500">
          Order Details
        </p>

        <h1 className="mt-2 break-all text-2xl font-bold text-slate-900">
          {order.orderNumber}
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Placed on {formatOrderDate(order.createdAt)}
        </p>

      </div>

      {/* Feedback */}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Customer Information */}

      <div className="grid gap-6 lg:grid-cols-2">

        <div className={panel}>

          <div className="mb-4 flex items-center gap-2">
            <User size={20} />

            <h2 className="text-lg font-semibold">
              Customer Information
            </h2>
          </div>

          <p className="font-medium text-slate-900">
            {address.fullName}
          </p>

          <p className="mt-2 text-sm text-slate-600">
            {address.phone}
          </p>

        </div>

        <div className={panel}>

          <div className="mb-4 flex items-center gap-2">
            <MapPin size={20} />

            <h2 className="text-lg font-semibold">
              Shipping Address
            </h2>
          </div>

          <div className="space-y-1 text-sm text-slate-600">

            <p>{address.addressLine1}</p>

            {address.addressLine2 && (
              <p>{address.addressLine2}</p>
            )}

            <p>
              {address.city}, {address.district}
            </p>

            <p>{address.postalCode}</p>

            <p>{address.country}</p>

          </div>

        </div>

      </div>

      {/* Seller Orders */}

      {order.sellerOrders.map((sellerOrder) => {
        const nextStatus = getNextOrderStatus(
          sellerOrder.status,
        )

        const updating =
          updateId === sellerOrder._id

        const cancelling =
          cancelId === sellerOrder._id

        return (
          <div
            key={sellerOrder._id}
            className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]"
          >

            <div className="space-y-6">

              {/* Ordered Products */}

              <div className={panel}>

                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                  <h2 className="text-lg font-semibold">
                    Ordered Products
                  </h2>

                  <OrderStatusBadge
                    status={sellerOrder.status}
                  />

                </div>

                <div className="divide-y divide-slate-100">

                  {sellerOrder.items.map(
                    (item, index) => (
                      <div
                        key={item._id || `${item.product}-${index}`}
                        className="flex flex-wrap items-center gap-4 py-5"
                      >

                        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">

                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package
                              size={28}
                              className="text-slate-400"
                            />
                          )}

                        </div>

                        <div className="min-w-0 flex-1">

                          <h3 className="break-words font-semibold text-slate-900">
                            {item.name}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            SKU: {item.sku}
                          </p>

                          <p className="mt-2 text-sm text-slate-600">
                            {formatCurrency(item.unitPrice)}
                            {' × '}
                            {item.quantity}
                          </p>

                        </div>

                        <p className="font-semibold text-slate-900">
                          {formatCurrency(item.totalPrice)}
                        </p>

                      </div>
                    ),
                  )}

                </div>

              </div>

              {/* Payment Summary */}

              <div className={panel}>

                <div className="mb-5 flex items-center gap-2">

                  <CreditCard size={20} />

                  <h2 className="text-lg font-semibold">
                    Payment Summary
                  </h2>

                </div>

                <div className="space-y-4 text-sm">

                  <div className="flex justify-between gap-3">

                    <span className="text-slate-500">
                      Payment Method
                    </span>

                    <span className="font-medium">
                      {order.paymentMethod === 'cod'
                        ? 'Cash on Delivery'
                        : 'Online Payment'}
                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-3">

                    <span className="text-slate-500">
                      Overall Payment Status
                    </span>

                    <PaymentStatusBadge
                      status={order.paymentStatus}
                    />

                  </div>

                  <div className="border-t border-slate-100 pt-4">

                    <div className="flex justify-between gap-3">

                      <span className="text-slate-500">
                        Subtotal
                      </span>

                      <span>
                        {formatCurrency(sellerOrder.subtotal)}
                      </span>

                    </div>

                    <div className="mt-3 flex justify-between gap-3">

                      <span className="text-slate-500">
                        Shipping Fee
                      </span>

                      <span>
                        {formatCurrency(sellerOrder.shippingFee)}
                      </span>

                    </div>

                  </div>

                  <div className="flex justify-between gap-3 border-t pt-4 text-lg font-bold">

                    <span>Order Total</span>

                    <span>
                      {formatCurrency(sellerOrder.totalAmount)}
                    </span>

                  </div>

                  {sellerOrder.status === 'cancelled' && (
                    <p className="text-xs text-red-600">
                      Cancelled order — original order value.
                    </p>
                  )}

                </div>

              </div>

              {/* Order Actions */}

              <div className={panel}>

                <h2 className="mb-4 text-lg font-semibold">
                  Manage Order
                </h2>

                <fieldset
                  disabled={saving}
                  className="space-y-4 disabled:opacity-60"
                >

                  {order.paymentMethod === 'card' &&
                    order.paymentStatus !== 'paid' &&
                    nextStatus && (
                      <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-700">
                        Online payment must be completed
                        before processing this order.
                      </div>
                    )}

                  {nextStatus &&
                    canUpdateOrder(order, sellerOrder) &&
                    !cancelling && (
                      <>

                        {!updating ? (
                          <button
                            type="button"
                            onClick={() => {
                              setError('')
                              setCancelId(null)
                              setTrackingNumber('')
                              setUpdateId(sellerOrder._id)
                            }}
                            className="w-full rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
                          >
                            {nextStatus === 'confirmed'
                              ? 'Confirm Order'
                              : nextStatus === 'processing'
                                ? 'Start Processing'
                                : nextStatus === 'shipped'
                                  ? 'Ship Order'
                                  : 'Mark as Delivered'}
                          </button>
                        ) : (
                          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">

                            <p className="text-sm font-medium">
                              Change status to{' '}
                              {ORDER_STATUS_LABELS[nextStatus]}?
                            </p>

                            {nextStatus === 'shipped' && (
                              <div>

                                <label className="mb-2 block text-sm font-medium">
                                  Tracking Number
                                </label>

                                <input
                                  type="text"
                                  value={trackingNumber}
                                  maxLength={100}
                                  onChange={(event) =>
                                    setTrackingNumber(
                                      event.target.value,
                                    )
                                  }
                                  placeholder="Enter tracking number"
                                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500"
                                />

                              </div>
                            )}

                            <div className="flex gap-3">

                              <button
                                type="button"
                                onClick={() => {
                                  setUpdateId(null)
                                  setTrackingNumber('')
                                }}
                                className="flex-1 rounded-lg border bg-white px-4 py-2 text-sm"
                              >
                                Back
                              </button>

                              <button
                                type="button"
                                disabled={
                                  saving ||
                                  (nextStatus === 'shipped' &&
                                    !trackingNumber.trim())
                                }
                                onClick={() =>
                                  void handleUpdate(sellerOrder)
                                }
                                className="flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                              >
                                Confirm Update
                              </button>

                            </div>

                          </div>
                        )}

                      </>
                    )}

                  {canCancelOrder(order, sellerOrder) &&
                    !updating && (
                      <>

                        {!cancelling ? (
                          <button
                            type="button"
                            onClick={() => {
                              setError('')
                              setUpdateId(null)
                              setReason('')
                              setCancelId(sellerOrder._id)
                            }}
                            className="w-full rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-600 hover:bg-red-50"
                          >
                            Cancel Order
                          </button>
                        ) : (
                          <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-4">

                            <h3 className="font-semibold text-red-800">
                              Confirm Cancellation
                            </h3>

                            <p className="text-sm text-red-700">
                              Cancelling this order will restore
                              the ordered product stock.
                              This action cannot be undone.
                            </p>

                            <textarea
                              value={reason}
                              maxLength={500}
                              rows={4}
                              onChange={(event) =>
                                setReason(event.target.value)
                              }
                              placeholder="Enter cancellation reason"
                              className="w-full rounded-lg border border-red-200 bg-white p-3 text-sm outline-none"
                            />

                            <p className="text-right text-xs text-red-600">
                              {reason.length}/500
                            </p>

                            <div className="flex gap-3">

                              <button
                                type="button"
                                onClick={() => {
                                  setCancelId(null)
                                  setReason('')
                                }}
                                className="flex-1 rounded-lg border bg-white px-4 py-2 text-sm"
                              >
                                Keep Order
                              </button>

                              <button
                                type="button"
                                disabled={!reason.trim() || saving}
                                onClick={() =>
                                  void handleCancel(sellerOrder)
                                }
                                className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                              >
                                Confirm Cancellation
                              </button>

                            </div>

                          </div>
                        )}

                      </>
                    )}

                  {sellerOrder.status === 'delivered' && (
                    <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">

                      Order marked as delivered.

                      {order.paymentMethod === 'cod' &&
                        order.paymentStatus !== 'paid' && (
                          <p className="mt-2">
                            COD payment verification is handled
                            by the administrator.
                          </p>
                        )}

                    </div>
                  )}

                  {sellerOrder.status === 'cancelled' && (
                    <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                      This order has been cancelled.
                    </div>
                  )}

                </fieldset>

                {saving && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-sm text-slate-500">

                    <Loader2
                      size={18}
                      className="animate-spin"
                    />

                    Updating order...

                  </div>
                )}

              </div>

            </div>

            {/* Order Timeline */}

            <OrderStatusTimeline
              sellerOrder={sellerOrder}
              createdAt={order.createdAt}
            />

          </div>
        )
      })}

    </div>
  )
}