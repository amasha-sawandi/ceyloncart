import apiClient from './apiClient'

import type {
  PaymentFilters,
  SellerPaymentsResponse,
  SellerPaymentResponse,
  SellerPaymentStatsResponse,
} from '../types/payment'

export const getSellerPayments = async (
  filters: PaymentFilters = {},
): Promise<SellerPaymentsResponse> => {
  const response =
    await apiClient.get<SellerPaymentsResponse>(
      '/payments/seller/all',
      {
        params: {
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
          ...(filters.status
            ? { status: filters.status }
            : {}),
          ...(filters.search?.trim()
            ? { search: filters.search.trim() }
            : {}),
        },
      },
    )

  return response.data
}

export const getSellerPaymentStats =
  async (): Promise<SellerPaymentStatsResponse> => {
    const response =
      await apiClient.get<SellerPaymentStatsResponse>(
        '/payments/seller/stats',
      )

    return response.data
  }

export const getSellerPaymentById = async (
  id: string,
): Promise<SellerPaymentResponse> => {
  const response =
    await apiClient.get<SellerPaymentResponse>(
      `/payments/seller/${encodeURIComponent(id)}`,
    )

  return response.data
}

const paymentService = {
  getSellerPayments,
  getSellerPaymentStats,
  getSellerPaymentById,
}

export default paymentService