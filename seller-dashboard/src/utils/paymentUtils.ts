import type { PaymentStatus } from '../types/payment'

export const PAYMENT_STATUS_LABELS: Record<
  PaymentStatus,
  string
> = {
  pending: 'Pending',
  processing: 'Processing',
  paid: 'Paid',
  failed: 'Failed',
  cancelled: 'Cancelled',
  partially_refunded: 'Partially Refunded',
  refunded: 'Refunded',
  chargedback: 'Chargeback',
}

export const PAYMENT_STATUS_COLORS: Record<
  PaymentStatus,
  string
> = {
  pending: 'bg-amber-100 text-amber-700',
  processing: 'bg-blue-100 text-blue-700',
  paid: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
  partially_refunded: 'bg-purple-100 text-purple-700',
  refunded: 'bg-indigo-100 text-indigo-700',
  chargedback: 'bg-rose-100 text-rose-700',
}

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'pending',
  'processing',
  'paid',
  'failed',
  'cancelled',
  'partially_refunded',
  'refunded',
  'chargedback',
]

export const formatPaymentCurrency = (
  amount: number,
): string => {
  return `Rs. ${new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`
}

export const formatPaymentDate = (
  value?: string | null,
): string => {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Colombo',
  }).format(date)
}

export const formatPaymentMethod = (
  method: string,
): string => {
  if (method === 'cod') return 'Cash on Delivery'
  if (method === 'card') return 'Card Payment'

  return method
}

export const formatPaymentGateway = (
  gateway: string,
): string => {
  if (gateway === 'manual') return 'Manual'
  if (gateway === 'payhere') return 'PayHere'

  return gateway
}