
import apiClient from "./apiClient";

import type {
  Product,
  ProductFilters,
  ProductListResponse,
} from "../types/product";

interface ProductResponse {
  success: boolean;
  message?: string;
  data: Product;
}

export const productService = {
  async getProducts(
    filters: ProductFilters = {}
  ): Promise<ProductListResponse> {
    const response =
      await apiClient.get<ProductListResponse>(
        "/products",
        {
          params: filters,
        }
      );

    return response.data;
  },

  async getProductById(
    productId: string
  ): Promise<Product> {
    const response =
      await apiClient.get<ProductResponse>(
        `/products/${productId}`
      );

    return response.data.data;
  },

  async getFeaturedProducts(
    limit: number = 10
  ): Promise<Product[]> {
    const response = await this.getProducts({
      isFeatured: true,
      page: 1,
      limit,
    });

    return response.data;
  },

  async getProductsByCategory(
    categoryId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<ProductListResponse> {
    return this.getProducts({
      category: categoryId,
      page,
      limit,
    });
  },

  async searchProducts(
    search: string,
    filters: ProductFilters = {}
  ): Promise<ProductListResponse> {
    return this.getProducts({
      ...filters,
      search: search.trim(),
    });
  },
};
