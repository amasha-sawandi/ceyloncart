
import apiClient from "./apiClient";

import type {
  Product,
  ProductFilters,
  ProductListResponse,
} from "../types/product";

interface BackendProductListResponse {
  success: boolean;
  message?: string;
  count?: number;
  products: Product[];
  pagination?: {
    currentPage: number;
    limit: number;
    totalProducts: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface BackendProductResponse {
  success: boolean;
  message?: string;
  product: Product;
}

export const productService = {
  async getProducts(
    filters: ProductFilters = {}
  ): Promise<ProductListResponse> {
    const response =
      await apiClient.get<BackendProductListResponse>(
        "/products",
        {
          params: filters,
        }
      );

    const result = response.data;

    if (!result.success || !Array.isArray(result.products)) {
      throw new Error(
        result.message || "Unable to load products."
      );
    }

    return {
      success: result.success,
      message: result.message,
      data: result.products,
      pagination: result.pagination
        ? {
            page: result.pagination.currentPage,
            limit: result.pagination.limit,
            total: result.pagination.totalProducts,
            totalPages: result.pagination.totalPages,
          }
        : undefined,
    };
  },

  async getProductById(
    productId: string
  ): Promise<Product> {
    const response =
      await apiClient.get<BackendProductResponse>(
        `/products/${encodeURIComponent(productId)}`
      );

    const result = response.data;

    if (!result.success || !result.product) {
      throw new Error(
        result.message || "Unable to load product."
      );
    }

    return result.product;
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
