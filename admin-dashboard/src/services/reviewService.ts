import apiClient from './apiClient'

import type {
  ReviewFilters,
  ReviewsResponse,
  ReviewResponse,
  ReviewStatsResponse,
  ReviewMutationResponse,
} from '../types/review'

export const reviewService = {
  async getReviews(filters: ReviewFilters = {}) {
    const response = await apiClient.get<ReviewsResponse>(
      '/reviews/admin/all',
      {
        params: {
          ...filters,
          page: filters.page ?? 1,
          limit: filters.limit ?? 10,
        },
      }
    )

    return response.data
  },

  async getReviewStats() {
    const response = await apiClient.get<ReviewStatsResponse>(
      '/reviews/admin/stats'
    )

    return response.data
  },

  async getReviewById(id: string) {
    const response = await apiClient.get<ReviewResponse>(
      `/reviews/admin/${encodeURIComponent(id)}`
    )

    return response.data
  },

  async moderateReview(
    id: string,
    status: 'approved' | 'rejected',
    reason = ''
  ) {
    const response = await apiClient.patch<ReviewMutationResponse>(
      `/reviews/admin/${encodeURIComponent(id)}/moderate`,
      {
        status,
        reason: reason.trim(),
      }
    )

    return response.data
  },

  async removeReview(id: string, reason: string) {
    const response = await apiClient.delete<ReviewMutationResponse>(
      `/reviews/admin/${encodeURIComponent(id)}`,
      {
        data: {
          reason: reason.trim(),
        },
      }
    )

    return response.data
  },
}

export default reviewService
