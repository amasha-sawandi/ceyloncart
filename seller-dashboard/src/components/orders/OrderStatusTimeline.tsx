import {
  Clock,
  CheckCircle,
  Package,
  Truck,
  PackageCheck,
  Check,
  XCircle,
} from 'lucide-react'

import type {
  SellerOrder,
  SellerOrderStatus,
} from '../../types/order'

import {
  formatOrderDate,
} from '../../utils/orderUtils'

interface OrderStatusTimelineProps {
  sellerOrder: SellerOrder
  createdAt: string
}

const STEPS = [
  {
    status: 'pending',
    label: 'Order Placed',
    description: 'Customer placed the order.',
    icon: Clock,
  },
  {
    status: 'confirmed',
    label: 'Order Confirmed',
    description: 'Seller confirmed the order.',
    icon: CheckCircle,
  },
  {
    status: 'processing',
    label: 'Processing',
    description: 'Preparing items for shipment.',
    icon: Package,
  },
  {
    status: 'shipped',
    label: 'Shipped',
    description: 'Order dispatched for delivery.',
    icon: Truck,
  },
  {
    status: 'delivered',
    label: 'Delivered',
    description: 'Customer received the order.',
    icon: PackageCheck,
  },
] as const

export default function OrderStatusTimeline({
  sellerOrder,
  createdAt,
}: OrderStatusTimelineProps) {
  const currentIndex = STEPS.findIndex(
    (step) => step.status === sellerOrder.status,
  )

  const getStepDate = (
    status: SellerOrderStatus,
  ): string | undefined => {
    switch (status) {
      case 'pending':
        return createdAt

      case 'shipped':
        return sellerOrder.shippedAt

      case 'delivered':
        return sellerOrder.deliveredAt

      default:
        return undefined
    }
  }

  if (sellerOrder.status === 'cancelled') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <h2 className="mb-6 text-lg font-semibold text-slate-900">
          Order Progress
        </h2>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5">

          <div className="flex items-center gap-3">

            <XCircle
              size={26}
              className="shrink-0 text-red-600"
            />

            <div>
              <h3 className="font-semibold text-red-800">
                Order Cancelled
              </h3>

              {sellerOrder.cancelledAt && (
                <p className="mt-1 text-sm text-red-600">
                  {formatOrderDate(
                    sellerOrder.cancelledAt,
                  )}
                </p>
              )}
            </div>

          </div>

          {sellerOrder.cancellationReason && (
            <div className="mt-4 border-t border-red-200 pt-4">

              <p className="text-xs font-semibold uppercase text-red-700">
                Cancellation Reason
              </p>

              <p className="mt-2 break-words text-sm text-red-700">
                {sellerOrder.cancellationReason}
              </p>

            </div>
          )}

        </div>

      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <h2 className="mb-6 text-lg font-semibold text-slate-900">
        Order Progress
      </h2>

      <div>

        {STEPS.map((step, index) => {
          const Icon = step.icon

          const completed = index < currentIndex

          const current = index === currentIndex

          const reached = completed || current

          const date = reached
            ? getStepDate(step.status)
            : undefined

          return (
            <div
              key={step.status}
              className="relative flex gap-4"
            >

              {index < STEPS.length - 1 && (
                <div
                  className={`absolute bottom-0 left-5 top-10 w-0.5 ${
                    completed
                      ? 'bg-emerald-500'
                      : 'bg-slate-200'
                  }`}
                />
              )}

              <div
                className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  reached
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >

                {completed ? (
                  <Check size={20} />
                ) : (
                  <Icon size={20} />
                )}

              </div>

              <div
                className={`min-w-0 flex-1 ${
                  index < STEPS.length - 1
                    ? 'pb-8'
                    : ''
                }`}
              >

                <div className="flex flex-wrap items-center gap-2">

                  <h3
                    className={`text-sm font-semibold ${
                      reached
                        ? 'text-slate-900'
                        : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </h3>

                  {current && (
                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700">
                      Current Status
                    </span>
                  )}

                </div>

                <p
                  className={`mt-1 text-sm ${
                    reached
                      ? 'text-slate-500'
                      : 'text-slate-400'
                  }`}
                >
                  {reached
                    ? step.description
                    : 'Awaiting update'}
                </p>

                {date && (
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    {formatOrderDate(date)}
                  </p>
                )}

                {step.status === 'shipped' &&
                  reached &&
                  sellerOrder.trackingNumber && (
                    <div className="mt-3 rounded-lg bg-slate-50 p-3">

                      <p className="text-xs text-slate-500">
                        Tracking Number
                      </p>

                      <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                        {sellerOrder.trackingNumber}
                      </p>

                    </div>
                  )}

              </div>

            </div>
          )
        })}

      </div>

    </div>
  )
}