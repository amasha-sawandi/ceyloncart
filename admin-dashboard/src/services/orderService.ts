import apiClient from './apiClient'

import type {
  OrderFilters,
  OrdersResponse,
  OrderResponse,
  OrderStatsResponse,
} from '../types/order'

export const orderService = {
  async getOrders(
    filters: OrderFilters = {}
  ): Promise<OrdersResponse> {
    const response = await apiClient.get<OrdersResponse>(
      '/orders/admin/all',
      {
        params: {
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
          search: filters.search?.trim() || undefined,
          status: filters.status,
          paymentStatus: filters.paymentStatus,
          paymentMethod: filters.paymentMethod,
        },
      }
    )

    return response.data
  },

  async getOrderStats(): Promise<OrderStatsResponse> {
    const response = await apiClient.get<OrderStatsResponse>(
      '/orders/admin/stats'
    )

    return response.data
  },

  async getOrderById(id: string): Promise<OrderResponse> {
    const response = await apiClient.get<OrderResponse>(
      `/orders/admin/${encodeURIComponent(id)}`
    )

    return response.data
  },

  async cancelSellerOrder(
    id: string,
    sellerOrderId: string,
    reason: string
  ): Promise<OrderResponse> {
    const response = await apiClient.patch<OrderResponse>(
      `/orders/admin/${encodeURIComponent(id)}/${encodeURIComponent(sellerOrderId)}/cancel`,
      { reason: reason.trim() }
    )

    return response.data
  },
}

export default orderService
