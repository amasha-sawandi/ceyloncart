
import apiClient from "./apiClient";

import type {
  Category,
  CategoryFilters,
} from "../types/category";

interface CategoryListResponse {
  success: boolean;
  message?: string;
  count?: number;
  categories: Category[];
}

interface CategoryResponse {
  success: boolean;
  message?: string;
  category?: Category;
  data?: Category;
}

export const categoryService = {
  async getCategories(
    filters: CategoryFilters = {}
  ): Promise<Category[]> {
    const response =
      await apiClient.get<CategoryListResponse>(
        "/categories",
        {
          params: filters,
        }
      );

    const result = response.data;

    if (
      !result.success ||
      !Array.isArray(result.categories)
    ) {
      throw new Error(
        result.message || "Unable to load categories."
      );
    }

    return result.categories;
  },

  async getCategoryById(
    categoryId: string
  ): Promise<Category> {
    const response =
      await apiClient.get<CategoryResponse>(
        `/categories/${encodeURIComponent(categoryId)}`
      );

    const result = response.data;
    const category = result.category ?? result.data;

    if (!result.success || !category) {
      throw new Error(
        result.message || "Unable to load category."
      );
    }

    return category;
  },
};
