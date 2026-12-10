
import apiClient from "./apiClient";

import type {
  CreateReviewRequest,
  UpdateReviewRequest,
  PublicReviewFilters,
  MyReviewFilters,
  ProductReviewsResponse,
  RatingSummaryResponse,
  MyReviewsResponse,
  ReviewResponse,
  DeleteReviewResponse,
} from "../types/review";

const reviewService = {
  // Get public product reviews
  async getProductReviews(
    productId: string,
    filters: PublicReviewFilters = {}
  ): Promise<ProductReviewsResponse> {
    const response =
      await apiClient.get<ProductReviewsResponse>(
        `/reviews/product/${encodeURIComponent(productId)}`,
        {
          params: {
            page: 1,
            limit: 10,
            sort: "newest",
            ...filters,
          },
        }
      );

    return response.data;
  },

  // Get product rating summary
  async getRatingSummary(
    productId: string
  ): Promise<RatingSummaryResponse> {
    const response =
      await apiClient.get<RatingSummaryResponse>(
        `/reviews/product/${encodeURIComponent(productId)}/summary`
      );

    return response.data;
  },

  // Create a new review
  async createReview(
    payload: CreateReviewRequest
  ): Promise<ReviewResponse> {
    const response =
      await apiClient.post<ReviewResponse>(
        "/reviews",
        payload
      );

    return response.data;
  },

  // Get logged-in customer's reviews
  async getMyReviews(
    filters: MyReviewFilters = {}
  ): Promise<MyReviewsResponse> {
    const response =
      await apiClient.get<MyReviewsResponse>(
        "/reviews/my-reviews",
        {
          params: {
            page: 1,
            limit: 10,
            ...filters,
          },
        }
      );

    return response.data;
  },

  // Get a single customer review
  async getMyReviewById(
    reviewId: string
  ): Promise<ReviewResponse> {
    const response =
      await apiClient.get<ReviewResponse>(
        `/reviews/my-reviews/${encodeURIComponent(reviewId)}`
      );

    return response.data;
  },

  // Update a customer review
  async updateReview(
    reviewId: string,
    payload: UpdateReviewRequest
  ): Promise<ReviewResponse> {
    const response =
      await apiClient.put<ReviewResponse>(
        `/reviews/${encodeURIComponent(reviewId)}`,
        payload
      );

    return response.data;
  },

  // Delete a customer review
  async deleteReview(
    reviewId: string
  ): Promise<DeleteReviewResponse> {
    const response =
      await apiClient.delete<DeleteReviewResponse>(
        `/reviews/${encodeURIComponent(reviewId)}`
      );

    return response.data;
  },
};

export default reviewService;
