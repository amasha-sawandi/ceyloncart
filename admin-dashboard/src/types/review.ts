export type ReviewStatus =
  | 'pending'
  | 'approved'
  | 'rejected'

export interface ReviewUser {
  _id: string
  name: string
  email?: string
  profileImage?: string
}

export interface ReviewProduct {
  _id: string
  name: string
  slug: string
  images: string[]
  rating: number
  numReviews: number
}

export interface ReviewOrder {
  _id: string
  orderNumber: string
  status: string
  paymentStatus: string
}

export interface Review {
  _id: string
  product: ReviewProduct | null
  customer: ReviewUser | null
  seller: ReviewUser | null
  order: ReviewOrder | null
  sellerOrder: string
  rating: number
  title: string
  comment: string
  status: ReviewStatus
  isVerifiedPurchase: boolean
  moderationReason: string
  moderatedBy?: ReviewUser | null
  moderatedAt?: string
  isEdited: boolean
  editedAt?: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ReviewStats {
  totalReviews: number
  activeReviews: number
  removedReviews: number
  pendingReviews: number
  approvedReviews: number
  rejectedReviews: number
  averageRating: number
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
  status?: ReviewStatus
  rating?: number
  productId?: string
  customerId?: string
  sellerId?: string
  page?: number
  limit?: number
}

export interface ReviewsResponse {
  success: boolean
  message?: string
  reviews: Review[]
  pagination: ReviewPagination
}

export interface ReviewResponse {
  success: boolean
  message?: string
  review: Review
}

export interface ReviewStatsResponse {
  success: boolean
  message?: string
  data: ReviewStats
}

export interface ReviewMutationResponse {
  success: boolean
  message?: string
}
