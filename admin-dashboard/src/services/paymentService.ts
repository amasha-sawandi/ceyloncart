import apiClient from './apiClient'

import type {
  PaymentFilters,
  PaymentsResponse,
  PaymentResponse,
  PaymentStatsResponse,
} from '../types/payment'

export const paymentService = {
  async getPayments(filters: PaymentFilters = {}) {
    const response = await apiClient.get<PaymentsResponse>(
      '/payments/admin/all',
      {
        params: {
          ...filters,
          search: filters.search?.trim() || undefined,
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
        },
      }
    )

    return response.data
  },

  async getPaymentStats() {
    const response = await apiClient.get<PaymentStatsResponse>(
      '/payments/admin/stats'
    )

    return response.data
  },

  async getPaymentById(id: string) {
    const response = await apiClient.get<PaymentResponse>(
      `/payments/admin/${encodeURIComponent(id)}`
    )

    return response.data
  },

  async confirmCODPayment(
    orderId: string,
    sellerOrderId: string,
    collectedAmount: number
  ) {
    const response = await apiClient.patch<PaymentResponse>(
      `/payments/admin/cod/${encodeURIComponent(orderId)}/${encodeURIComponent(sellerOrderId)}/confirm`,
      { collectedAmount }
    )

    return response.data
  },
}

export default paymentService
