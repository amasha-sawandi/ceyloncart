import type { Refund } from './refund'

export type PaymentStatus =
  | 'pending'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'partially_refunded'
  | 'refunded'
  | 'chargedback'

export type PaymentMethod = 'cod' | 'card'

export type PaymentGateway = 'manual' | 'payhere'

export interface PaymentUser {
  _id: string
  name: string
  email?: string
  phone?: string
  profileImage?: string
}

export interface PaymentOrder {
  _id: string
  orderNumber: string
  status: string
  paymentStatus: string
  totalAmount?: number
}

export interface Payment {
  _id: string
  paymentReference: string
  order: PaymentOrder | string | null
  sellerOrder?: string
  customer: PaymentUser | string | null
  paymentMethod: PaymentMethod
  paymentGateway: PaymentGateway
  amount: number
  currency: string
  status: PaymentStatus
  gatewayPaymentId?: string
  gatewayStatusCode?: string
  failureReason?: string
  verified: boolean
  verifiedAt?: string
  paidAt?: string
  collectedBy?: PaymentUser | string | null
  refundedAmount: number
  refunds: Refund[]
  expiresAt?: string
  createdAt: string
  updatedAt: string
}

export interface PaymentStats {
  totalPayments: number
  grossCollected: number
  totalRefunded: number
  netCollected: number
  pendingAmount: number
  failedAmount: number
  chargebackAmount: number
  paymentStatuses: Record<PaymentStatus, number>
  paymentMethods: Record<PaymentMethod, number>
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
  search?: string
  status?: PaymentStatus
  paymentMethod?: PaymentMethod
  paymentGateway?: PaymentGateway
  page?: number
  limit?: number
}

export interface PaymentsResponse {
  success: boolean
  message?: string
  payments: Payment[]
  pagination: PaymentPagination
}

export interface PaymentResponse {
  success: boolean
  message?: string
  payment: Payment
}

export interface PaymentStatsResponse {
  success: boolean
  message?: string
  stats: PaymentStats
}
