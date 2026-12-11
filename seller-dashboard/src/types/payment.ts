export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'partially_refunded'
  | 'refunded'
  | 'chargedback'

export interface PaymentOrder {
  _id: string
  orderNumber: string
  status: string
}

export interface SellerPayment {
  _id: string
  paymentReference: string
  order: PaymentOrder
  sellerOrder: string
  customerName: string
  paymentMethod: 'cod'
  paymentGateway: 'manual'
  amount: number
  currency: string
  status: PaymentStatus
  verified: boolean
  verifiedAt?: string | null
  paidAt?: string | null
  refundedAmount: number
  createdAt: string
  updatedAt: string
}

export interface SellerPaymentStats {
  totalPayments: number
  grossCollected: number
  totalRefunded: number
  netCollected: number
  pendingAmount: number
  failedAmount: number
  chargebackAmount: number
  paymentStatuses: Record<PaymentStatus, number>
  currency: string
}

export interface PaymentPagination {
  currentPage: number
  totalPages: number
  totalPayments: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface PaymentFilters {
  status?: PaymentStatus
  search?: string
  page?: number
  limit?: number
}

export interface SellerPaymentsResponse {
  success: boolean
  payments: SellerPayment[]
  pagination: PaymentPagination
  message?: string
}

export interface SellerPaymentResponse {
  success: boolean
  payment: SellerPayment
  message?: string
}

export interface SellerPaymentStatsResponse {
  success: boolean
  stats: SellerPaymentStats
  message?: string
}