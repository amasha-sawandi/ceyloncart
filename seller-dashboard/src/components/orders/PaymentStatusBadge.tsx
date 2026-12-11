import type { PaymentStatus } from '../../types/order'

import {
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_STYLES,
} from '../../utils/orderUtils'

interface PaymentStatusBadgeProps {
  status: PaymentStatus
}

export default function PaymentStatusBadge({
  status,
}: PaymentStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        PAYMENT_STATUS_STYLES[status] ||
        'bg-slate-100 text-slate-700'
      }`}
    >
      {PAYMENT_STATUS_LABELS[status] || status}
    </span>
  )
}