import apiClient from './apiClient'

import type {
  CreateRefundRequest,
  RefundsResponse,
  RefundMutationResponse,
} from '../types/refund'

export const refundService = {
  async getRefunds(paymentId: string) {
    const response = await apiClient.get<RefundsResponse>(
      `/refunds/${encodeURIComponent(paymentId)}`
    )

    return response.data
  },

  async createRefund(
    paymentId: string,
    data: CreateRefundRequest
  ) {
    const response = await apiClient.post<RefundMutationResponse>(
      `/refunds/${encodeURIComponent(paymentId)}`,
      {
        ...data,
        reason: data.reason.trim(),
      }
    )

    return response.data
  },

  async processRefund(
    paymentId: string,
    refundId: string
  ) {
    const response = await apiClient.patch<RefundMutationResponse>(
      `/refunds/${encodeURIComponent(paymentId)}/${encodeURIComponent(refundId)}/process`
    )

    return response.data
  },

  async confirmRefund(
    paymentId: string,
    refundId: string,
    transactionReference: string
  ) {
    const response = await apiClient.patch<RefundMutationResponse>(
      `/refunds/${encodeURIComponent(paymentId)}/${encodeURIComponent(refundId)}/confirm`,
      {
        transactionReference: transactionReference.trim(),
      }
    )

    return response.data
  },
}

export default refundService
