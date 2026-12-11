import apiClient from './apiClient'

import type {
  ReviewFilters,
  SellerReviewsResponse,
  SellerReviewResponse,
  SellerReviewStatsResponse,
} from '../types/review'

export const getSellerReviews = async (
  filters: ReviewFilters = {}
): Promise<SellerReviewsResponse> => {
  const response =
    await apiClient.get<SellerReviewsResponse>(
      '/reviews/seller/all',
      {
        params: {
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
          search: filters.search?.trim() || undefined,
          status: filters.status,
          rating: filters.rating,
          productId: filters.productId,
        },
      }
    )

  return response.data
}

export const getSellerReviewStats =
  async (): Promise<SellerReviewStatsResponse> => {
    const response =
      await apiClient.get<SellerReviewStatsResponse>(
        '/reviews/seller/stats'
      )

    return response.data
  }

export const getSellerReviewById = async (
  id: string
): Promise<SellerReviewResponse> => {
  const response =
    await apiClient.get<SellerReviewResponse>(
      `/reviews/seller/${encodeURIComponent(id)}`
    )

  return response.data
}

const reviewService = {
  getSellerReviews,
  getSellerReviewStats,
  getSellerReviewById,
}

export default reviewService