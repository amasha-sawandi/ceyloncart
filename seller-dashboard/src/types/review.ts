export type ReviewStatus =
  | 'pending'
  | 'approved'
  | 'rejected'

export interface ReviewProduct {
  _id: string
  name: string
  images?: string[]
  slug?: string
}

export interface ReviewCustomer {
  _id: string
  name: string
}

export interface SellerReview {
  _id: string
  product: ReviewProduct | null
  customer: ReviewCustomer | null
  rating: number
  title: string
  comment: string
  status: ReviewStatus
  isVerifiedPurchase: boolean
  isEdited: boolean
  editedAt?: string
  createdAt: string
  updatedAt: string
}

export interface ReviewStats {
  totalReviews: number
  pendingReviews: number
  approvedReviews: number
  rejectedReviews: number
  verifiedReviews: number
  averageRating: number
  ratedReviews: number
  ratingDistribution: Record<number, number>
}

export interface ReviewPagination {
  currentPage: number
  totalPages: number
  totalReviews: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface ReviewFilters {
  search?: string
  status?: ReviewStatus | 'all'
  rating?: number | 'all'
  productId?: string
  page?: number
  limit?: number
}

export interface SellerReviewsResponse {
  success: boolean
  reviews: SellerReview[]
  pagination: ReviewPagination
  message?: string
}

export interface SellerReviewResponse {
  success: boolean
  review: SellerReview
  message?: string
}

export interface SellerReviewStatsResponse {
  success: boolean
  stats: ReviewStats
  message?: string
}