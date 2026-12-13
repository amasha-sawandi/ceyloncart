import { Eye, ShoppingBag, LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

import type { Order } from '../../types/order'
import OrderStatusBadge from './OrderStatusBadge'
import { formatCurrency } from './OrderStatsCards'

interface Props {
  orders: Order[]
  isLoading: boolean
}

export default function OrderTable({
  orders,
  isLoading,
}: Props) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <LoaderCircle className="mx-auto mb-3 animate-spin text-slate-500" />
        <p className="text-sm text-slate-500">Loading orders...</p>
      </div>
    )
  }

  if (!orders.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <ShoppingBag size={40} className="mx-auto mb-3 text-slate-400" />
        <h3 className="font-semibold">No orders found</h3>
        <p className="mt-2 text-sm text-slate-500">
          Try changing your search or filters.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {[
              'Order',
              'Customer',
              'Seller Orders',
              'Total Amount',
              'Payment',
              'Order Status',
              'Actions',
            ].map((heading) => (
              <th key={heading} className="px-5 py-4">
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {orders.map((order) => {
            const customer =
              typeof order.customer === 'object'
                ? order.customer
                : null

            return (
              <tr key={order._id} className="hover:bg-slate-50">
                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-900">
                    {order.orderNumber}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(order.createdAt).toLocaleDateString('en-GB')}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <p className="font-medium">
                    {customer?.name || order.shippingAddress?.fullName || 'Unavailable'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {customer?.email || '—'}
                  </p>
                </td>

                <td className="px-5 py-4">
                  {order.sellerOrders.length}
                </td>

                <td className="px-5 py-4 font-semibold">
                  {formatCurrency(order.totalAmount)}
                </td>

                <td className="px-5 py-4">
                  <p className="mb-2 text-xs text-slate-500">
                    {order.paymentMethod === 'cod'
                      ? 'Cash on Delivery'
                      : 'Card Payment'}
                  </p>

                  <OrderStatusBadge status={order.paymentStatus} />
                </td>

                <td className="px-5 py-4">
                  <OrderStatusBadge status={order.status} />
                </td>

                <td className="px-5 py-4">
                  <Link
                    to={`/orders/${order._id}`}
                    title="View order"
                    aria-label={`View ${order.orderNumber}`}
                    className="inline-flex rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                  >
                    <Eye size={18} />
                  </Link>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
