
export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parent?: string | Category | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryFilters {
  search?: string;
  parent?: string;
}
