import apiClient from './apiClient'

import type {
  CategoryRequest,
  CategoriesResponse,
  CategoryResponse,
  DeleteCategoryResponse,
} from '../types/category'

export const categoryService = {
  async getCategories(): Promise<CategoriesResponse> {
    const response = await apiClient.get<CategoriesResponse>(
      '/categories'
    )

    return response.data
  },

  async getCategoryById(id: string): Promise<CategoryResponse> {
    const response = await apiClient.get<CategoryResponse>(
      `/categories/${encodeURIComponent(id)}`
    )

    return response.data
  },

  async createCategory(
    data: CategoryRequest
  ): Promise<CategoryResponse> {
    const response = await apiClient.post<CategoryResponse>(
      '/categories',
      data
    )

    return response.data
  },

  async updateCategory(
    id: string,
    data: Omit<CategoryRequest, 'parentCategory'>
  ): Promise<CategoryResponse> {
    const response = await apiClient.put<CategoryResponse>(
      `/categories/${encodeURIComponent(id)}`,
      data
    )

    return response.data
  },

  async deleteCategory(
    id: string
  ): Promise<DeleteCategoryResponse> {
    const response = await apiClient.delete<DeleteCategoryResponse>(
      `/categories/${encodeURIComponent(id)}`
    )

    return response.data
  },
}

export default categoryService
