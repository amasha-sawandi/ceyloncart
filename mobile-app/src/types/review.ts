
export type ReviewStatus =
  | "pending"
  | "approved"
  | "rejected";

export type ReviewSort =
  | "newest"
  | "oldest"
  | "highest"
  | "lowest";

export interface ReviewCustomer {
  name: string;
  profileImage?: string;
}

export interface ReviewProduct {
  _id: string;
  name: string;
  slug?: string;
  images?: (string | {
    url: string;
    publicId?: string;
  })[];
  price?: number;
  discountPrice?: number;
  rating?: number;
  numReviews?: number;
}

export interface ReviewOrder {
  _id: string;
  orderNumber: string;
  status: string;
}

export interface PublicReview {
  _id: string;
  customer: ReviewCustomer;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  isEdited: boolean;
  createdAt: string;
  editedAt?: string;
}

export interface MyReview {
  _id: string;
  product: string | ReviewProduct | null;
  order: string | ReviewOrder | null;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  moderationReason?: string;
  isVerifiedPurchase: boolean;
  isEdited: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  editedAt?: string;
}

export interface RatingDistribution {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface RatingSummary {
  productId: string;
  productName: string;
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistribution;
  percentages: RatingDistribution;
  recommendationPercentage: number;
}

export interface ReviewPagination {
  currentPage: number;
  totalPages: number;
  totalReviews: number;
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ReviewInput {
  rating: number;
  title: string;
  comment: string;
}

export interface CreateReviewRequest
  extends ReviewInput {
  productId: string;
  orderId: string;
}

export interface UpdateReviewRequest {
  rating?: number;
  title?: string;
  comment?: string;
}

export interface PublicReviewFilters {
  page?: number;
  limit?: number;
  rating?: number;
  sort?: ReviewSort;
}

export interface MyReviewFilters {
  page?: number;
  limit?: number;
  status?: ReviewStatus;
}

export interface ProductReviewsResponse {
  success: boolean;
  message?: string;
  product: {
    _id: string;
    name: string;
    slug: string;
    rating: number;
    numReviews: number;
  };
  ratingSummary: {
    distribution: RatingDistribution;
    totalReviews: number;
  };
  reviews: PublicReview[];
  pagination: ReviewPagination;
}

export interface RatingSummaryResponse {
  success: boolean;
  message?: string;
  data: RatingSummary;
}

export interface MyReviewsResponse {
  success: boolean;
  message?: string;
  reviews: MyReview[];
  pagination: ReviewPagination;
}

export interface ReviewResponse {
  success: boolean;
  message?: string;
  review: MyReview;
}

export interface DeleteReviewResponse {
  success: boolean;
  message?: string;
}
