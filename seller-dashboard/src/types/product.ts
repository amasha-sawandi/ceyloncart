
import type { CategoryReference } from "./category";

export type ProductStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface ProductSeller {
  _id: string;
  name: string;
  email?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice: number | null;
  sellingPrice?: number;
  stock: number;
  sku: string;
  category: string | CategoryReference | null;
  seller: string | ProductSeller;
  brand: string;
  images: string[];
  tags: string[];
  rating: number;
  numReviews: number;
  status: ProductStatus;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductStatistics {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
}

export interface SellerProductsResponse {
  success: boolean;
  statistics: ProductStatistics;
  count: number;
  products: Product[];
  message?: string;
}

export interface CreateProductRequest {
  name: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  category: string;
  brand?: string;
  images?: string[];
  tags?: string[];
}

export type UpdateProductRequest =
  Partial<CreateProductRequest>;

export interface ProductResponse {
  success: boolean;
  message?: string;
  product: Product;
}

export interface DeleteProductResponse {
  success: boolean;
  message: string;
}

export interface UploadedImage {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  size: number;
}

export interface ImageUploadResponse {
  success: boolean;
  message: string;
  count: number;
  images: UploadedImage[];
  imageUrls: string[];
}

export type ProductStatusFilter =
  | "all"
  | ProductStatus;

export type ProductStockFilter =
  | "all"
  | "in-stock"
  | "low-stock"
  | "out-of-stock";

export type ProductSort =
  | "newest"
  | "oldest"
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc"
  | "stock-asc"
  | "stock-desc";
