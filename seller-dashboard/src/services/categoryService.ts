
import apiClient from './apiClient'

import type {
  CategoryListResponse,
  CategoryResponse,
} from '../types/category'

export const categoryService = {
  // Get all available categories
  async getCategories(): Promise<CategoryListResponse> {
    const response =
      await apiClient.get<CategoryListResponse>(
        '/categories',
      )

    return response.data
  },

  // Get category details
  async getCategoryById(
    id: string,
  ): Promise<CategoryResponse> {
    const response =
      await apiClient.get<CategoryResponse>(
        `/categories/${encodeURIComponent(id)}`,
      )

    return response.data
  },
}

export default categoryService
