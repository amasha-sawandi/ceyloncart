import apiClient from './apiClient'

import type {
  ProductsResponse,
  ProductStatusResponse,
} from '../types/product'

export const productService = {
  async getProducts(): Promise<ProductsResponse> {
    const response = await apiClient.get<ProductsResponse>(
      '/products/admin/all'
    )

    return response.data
  },

  async updateProductStatus(
    id: string,
    status: 'approved' | 'rejected'
  ): Promise<ProductStatusResponse> {
    const response = await apiClient.patch<ProductStatusResponse>(
      `/products/${encodeURIComponent(id)}/status`,
      { status }
    )

    return response.data
  },
}

export default productService
