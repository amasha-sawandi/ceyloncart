import type { SellerOrderStatus } from '../../types/order'

import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from '../../utils/orderUtils'

interface OrderStatusBadgeProps {
  status: SellerOrderStatus
}

export default function OrderStatusBadge({
  status,
}: OrderStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        ORDER_STATUS_STYLES[status] ||
        'bg-slate-100 text-slate-700'
      }`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />

      {ORDER_STATUS_LABELS[status] || status}
    </span>
  )
}