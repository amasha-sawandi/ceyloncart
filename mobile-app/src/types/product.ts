
import type { Category } from "./category";

export type ProductStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface ProductImage {
  url: string;
  publicId?: string;
}

export interface ProductSeller {
  _id: string;
  name: string;
  email?: string;
  profileImage?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;

  price: number;
  discountPrice?: number | null;
  stock: number;
  sku: string;

  category: string | Category;
  seller: string | ProductSeller;

  brand?: string;
  images: (string | ProductImage)[];
  tags?: string[];

  rating: number;
  numReviews: number;

  status: ProductStatus;
  isActive: boolean;
  isFeatured: boolean;

  createdAt: string;
  updatedAt: string;
}

export type ProductSort =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc"
  | "rating"
  | "popular";

export interface ProductFilters {
  search?: string;
  category?: string;
  brand?: string;

  minPrice?: number;
  maxPrice?: number;

  isFeatured?: boolean;
  inStock?: boolean;

  sort?: ProductSort;

  page?: number;
  limit?: number;
}

export interface ProductPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ProductListResponse {
  success: boolean;
  message?: string;
  data: Product[];
  pagination?: ProductPagination;
}
