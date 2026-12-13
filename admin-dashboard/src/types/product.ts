export type ProductStatus = 'pending' | 'approved' | 'rejected'

export interface ProductCategory {
  _id: string
  name: string
  slug: string
}

export interface ProductSeller {
  _id: string
  name: string
  email: string
}

export interface Product {
  _id: string
  name: string
  slug: string
  description: string
  price: number
  discountPrice: number | null
  stock: number
  sku: string
  category: ProductCategory | null
  seller: ProductSeller | null
  brand: string
  images: string[]
  tags: string[]
  rating: number
  numReviews: number
  status: ProductStatus
  isActive: boolean
  isFeatured: boolean
  createdAt: string
  updatedAt: string
}

export interface ProductStats {
  total: number
  approved: number
  pending: number
  rejected: number
}

export interface ProductsResponse {
  success: boolean
  message?: string
  statistics: ProductStats
  count: number
  products: Product[]
}

export interface ProductStatusResponse {
  success: boolean
  message?: string
  product: Omit<Product, 'category' | 'seller'> & {
    category: string
    seller: string
  }
}
