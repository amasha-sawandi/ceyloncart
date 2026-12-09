
import apiClient from "./apiClient";

import type {
  Category,
  CategoryFilters,
} from "../types/category";

interface CategoryListResponse {
  success: boolean;
  message?: string;
  data: Category[];
}

interface CategoryResponse {
  success: boolean;
  message?: string;
  data: Category;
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

    return response.data.data;
  },

  async getCategoryById(
    categoryId: string
  ): Promise<Category> {
    const response =
      await apiClient.get<CategoryResponse>(
        `/categories/${categoryId}`
      );

    return response.data.data;
  },
};
