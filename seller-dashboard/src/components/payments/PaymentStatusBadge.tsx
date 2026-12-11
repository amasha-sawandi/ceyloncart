import type { PaymentStatus } from '../../types/payment'

import {
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUS_COLORS,
} from '../../utils/paymentUtils'

interface PaymentStatusBadgeProps {
  status: PaymentStatus
}

export default function PaymentStatusBadge({
  status,
}: PaymentStatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        PAYMENT_STATUS_COLORS[status] ??
        'bg-slate-100 text-slate-600'
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {PAYMENT_STATUS_LABELS[status] ?? status}
    </span>
  )
}