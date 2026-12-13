export type RefundStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'

export interface Refund {
  _id: string
  refundReference: string
  sellerOrder: string
  amount: number
  reason: string
  status: RefundStatus
  gatewayRefundId?: string
  processedBy?: {
    _id: string
    name: string
    email?: string
  } | string | null
  processedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateRefundRequest {
  sellerOrderId: string
  amount: number
  reason: string
}

export interface RefundsResponse {
  success: boolean
  message?: string
  paymentReference: string
  paymentAmount: number
  currency: string
  paymentStatus: string
  refundedAmount: number
  totalRefunds: number
  refunds: Refund[]
}

export interface RefundMutationResponse {
  success: boolean
  message?: string
}
