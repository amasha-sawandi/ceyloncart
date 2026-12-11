import apiClient from './apiClient'

import type {
  OrderFilters,
  OrderListResponse,
  OrderResponse,
  OrderStatsResponse,
  UpdateOrderStatusRequest,
  CancelOrderRequest,
} from '../types/order'

const BASE_PATH = '/orders/seller'

export const orderService = {
  async getOrders(
    filters: OrderFilters = {},
  ): Promise<OrderListResponse> {
    const response =
      await apiClient.get<OrderListResponse>(
        `${BASE_PATH}/orders`,
        {
          params: {
            page: filters.page ?? 1,
            limit: filters.limit ?? 10,
            ...(filters.status
              ? { status: filters.status }
              : {}),
          },
        },
      )

    return response.data
  },

  async getOrderStats(): Promise<OrderStatsResponse> {
    const response =
      await apiClient.get<OrderStatsResponse>(
        `${BASE_PATH}/stats`,
      )

    return response.data
  },

  async getOrderById(
    id: string,
  ): Promise<OrderResponse> {
    const response =
      await apiClient.get<OrderResponse>(
        `${BASE_PATH}/orders/${encodeURIComponent(id)}`,
      )

    return response.data
  },

  async updateOrderStatus(
    id: string,
    sellerOrderId: string,
    data: UpdateOrderStatusRequest,
  ): Promise<OrderResponse> {
    const response =
      await apiClient.patch<OrderResponse>(
        `${BASE_PATH}/orders/${encodeURIComponent(id)}/${encodeURIComponent(sellerOrderId)}/status`,
        data,
      )

    return response.data
  },

  async cancelOrder(
    id: string,
    sellerOrderId: string,
    data: CancelOrderRequest,
  ): Promise<OrderResponse> {
    const reason = data.reason.trim()

    if (!reason || reason.length > 500) {
      throw new Error(
        'Please provide a valid cancellation reason.',
      )
    }

    const response =
      await apiClient.patch<OrderResponse>(
        `${BASE_PATH}/orders/${encodeURIComponent(id)}/${encodeURIComponent(sellerOrderId)}/cancel`,
        { reason },
      )

    return response.data
  },
}

export default orderService