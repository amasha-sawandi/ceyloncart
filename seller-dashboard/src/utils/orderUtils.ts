import type {
  Order,
  SellerOrder,
  SellerOrderStatus,
  PaymentStatus,
  UpdateOrderStatus,
} from '../types/order'

export const ORDER_STATUS_LABELS: Record<
  SellerOrderStatus,
  string
> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const PAYMENT_STATUS_LABELS: Record<
  PaymentStatus,
  string
> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  partially_refunded: 'Partially Refunded',
  refunded: 'Refunded',
}

export const ORDER_STATUS_STYLES: Record<
  SellerOrderStatus,
  string
> = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-blue-100 text-blue-700',
  processing: 'bg-purple-100 text-purple-700',
  shipped: 'bg-cyan-100 text-cyan-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
}

export const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  string
> = {
  pending: 'bg-amber-100 text-amber-700',
  paid: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  partially_refunded: 'bg-purple-100 text-purple-700',
  refunded: 'bg-slate-100 text-slate-700',
}

export function formatCurrency(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatOrderDate(date: string): string {
  const value = new Date(date)

  if (Number.isNaN(value.getTime())) {
    return '—'
  }

  return value.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function getNextOrderStatus(
  status: SellerOrderStatus,
): UpdateOrderStatus | null {
  switch (status) {
    case 'pending':
      return 'confirmed'

    case 'confirmed':
      return 'processing'

    case 'processing':
      return 'shipped'

    case 'shipped':
      return 'delivered'

    default:
      return null
  }
}

export function canUpdateOrder(
  order: Order,
  sellerOrder: SellerOrder,
): boolean {
  if (
    order.paymentMethod === 'card' &&
    order.paymentStatus !== 'paid'
  ) {
    return false
  }

  return getNextOrderStatus(sellerOrder.status) !== null
}

export function canCancelOrder(
  order: Order,
  sellerOrder: SellerOrder,
): boolean {
  return (
    order.paymentMethod === 'cod' &&
    order.paymentStatus === 'pending' &&
    ['pending', 'confirmed', 'processing'].includes(
      sellerOrder.status,
    )
  )
}

export function getOrderItemCount(
  sellerOrder: SellerOrder,
): number {
  return sellerOrder.items.reduce(
    (total, item) => total + item.quantity,
    0,
  )
}