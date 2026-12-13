import axios from 'axios'

export function formatCurrency(amount: number) {
  return `Rs. ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatDate(value?: string) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-GB', {
    timeZone: 'Asia/Colombo',
  })
}

export function formatStatus(status: string) {
  if (status === 'chargedback') return 'Chargeback'

  return status
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function formatMethod(method: string) {
  return method === 'cod'
    ? 'Cash on Delivery'
    : 'Card Payment'
}

export function formatGateway(gateway: string) {
  return gateway === 'payhere'
    ? 'PayHere'
    : 'Manual'
}

export function getStatusColor(status: string) {
  switch (status) {
    case 'paid':
    case 'completed':
      return 'bg-emerald-50 text-emerald-700'

    case 'pending':
      return 'bg-amber-50 text-amber-700'

    case 'processing':
      return 'bg-blue-50 text-blue-700'

    case 'refunded':
    case 'partially_refunded':
      return 'bg-violet-50 text-violet-700'

    case 'failed':
    case 'cancelled':
    case 'chargedback':
      return 'bg-red-50 text-red-700'

    default:
      return 'bg-slate-100 text-slate-700'
  }
}

export function getPaymentError(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ||
      'Unable to connect to the server.'
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}
