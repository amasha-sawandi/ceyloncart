import {
  Eye,
  ShoppingBag,
  Package,
} from 'lucide-react'

import type { Order } from '../../types/order'

import OrderStatusBadge from './OrderStatusBadge'
import PaymentStatusBadge from './PaymentStatusBadge'

import {
  formatCurrency,
  formatOrderDate,
  getOrderItemCount,
} from '../../utils/orderUtils'

interface OrderTableProps {
  orders: Order[]
  onView: (order: Order) => void
}

export default function OrderTable({
  orders,
  onView,
}: OrderTableProps) {
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
          <ShoppingBag
            size={30}
            className="text-slate-400"
          />
        </div>

        <h3 className="text-lg font-semibold text-slate-900">
          No orders found
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Customer orders will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] text-left">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              {[
                'Order',
                'Customer',
                'Products',
                'Total Amount',
                'Payment',
                'Order Status',
                'Date',
                'Action',
              ].map((heading) => (
                <th
                  key={heading}
                  className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {orders.flatMap((order) =>
              order.sellerOrders.map((sellerOrder) => {
                const firstItem = sellerOrder.items[0]

                return (
                  <tr
                    key={`${order._id}-${sellerOrder._id}`}
                    className="transition-colors hover:bg-slate-50"
                  >
                    {/* Order Number */}
                    <td className="px-5 py-5">
                      <p className="max-w-[190px] break-all text-sm font-semibold text-slate-900">
                        {order.orderNumber}
                      </p>
                    </td>

                    {/* Customer */}
                    <td className="px-5 py-5">
                      <p className="whitespace-nowrap text-sm font-medium text-slate-900">
                        {order.shippingAddress.fullName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {order.shippingAddress.city}
                      </p>
                    </td>

                    {/* Products */}
                    <td className="px-5 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                          {firstItem?.image ? (
                            <img
                              src={firstItem.image}
                              alt={firstItem.name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <Package
                              size={20}
                              className="text-slate-400"
                            />
                          )}
                        </div>

                        <div>
                          <p className="max-w-[160px] truncate text-sm font-medium text-slate-900">
                            {firstItem?.name ||
                              'Order items'}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {getOrderItemCount(
                              sellerOrder,
                            )}{' '}
                            unit(s)

                            {sellerOrder.items.length > 1
                              ? ` · +${sellerOrder.items.length - 1} products`
                              : ''}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Amount */}
                    <td className="whitespace-nowrap px-5 py-5">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(
                          sellerOrder.totalAmount,
                        )}
                      </p>
                    </td>

                    {/* Payment */}
                    <td className="px-5 py-5">
                      <p className="mb-2 text-xs font-medium text-slate-600">
                        {order.paymentMethod === 'cod'
                          ? 'Cash on Delivery'
                          : 'Online Payment'}
                      </p>

                      <PaymentStatusBadge
                        status={order.paymentStatus}
                      />

                      <p className="mt-1 text-xs text-slate-400">
                        Overall payment
                      </p>
                    </td>

                    {/* Order Status */}
                    <td className="px-5 py-5">
                      <OrderStatusBadge
                        status={sellerOrder.status}
                      />
                    </td>

                    {/* Date */}
                    <td className="whitespace-nowrap px-5 py-5 text-sm text-slate-600">
                      {formatOrderDate(
                        order.createdAt,
                      )}
                    </td>

                    {/* View Button */}
                    <td className="px-5 py-5">
                      <button
                        type="button"
                        onClick={() => onView(order)}
                        title="View order details"
                        aria-label={`View order ${order.orderNumber}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-100"
                      >
                        <Eye size={16} />
                        View
                      </button>
                    </td>
                  </tr>
                )
              }),
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}