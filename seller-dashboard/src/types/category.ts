
export interface CategoryReference {
  _id: string;
  name: string;
  slug: string;
}

export interface Category extends CategoryReference {
  description?: string;
  image?: string;
  parentCategory: string | CategoryReference | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryListResponse {
  success: boolean;
  count: number;
  categories: Category[];
  message?: string;
}

export interface CategoryResponse {
  success: boolean;
  category: Category;
  message?: string;
}
