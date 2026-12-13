export interface CategoryReference {
  _id: string
  name: string
  slug: string
}

export interface Category extends CategoryReference {
  description: string
  image: string
  parentCategory: CategoryReference | string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CategoryStats {
  total: number
  mainCategories: number
  subcategories: number
  withImages: number
}

export interface CategoryRequest {
  name: string
  description: string
  image: string
  parentCategory?: string | null
}

export interface CategoriesResponse {
  success: boolean
  message?: string
  count: number
  categories: Category[]
}

export interface CategoryResponse {
  success: boolean
  message?: string
  category: Category
}

export interface DeleteCategoryResponse {
  success: boolean
  message: string
}
