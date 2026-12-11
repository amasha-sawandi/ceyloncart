
import apiClient from './apiClient'

import type {
  Product,
  SellerProductsResponse,
  CreateProductRequest,
  UpdateProductRequest,
  ProductResponse,
  DeleteProductResponse,
} from '../types/product'

export const productService = {
  // Get all products belonging to the seller
  async getMyProducts(): Promise<SellerProductsResponse> {
    const response =
      await apiClient.get<SellerProductsResponse>(
        '/products/my-products',
      )

    return response.data
  },

  // Find a product belonging to the seller
  async getMyProductById(id: string): Promise<Product> {
    const response = await this.getMyProducts()

    const product = response.products.find(
      (item) => item._id === id,
    )

    if (!product) {
      throw new Error('Product not found')
    }

    return product
  },

  // Create a new product
  async createProduct(
    data: CreateProductRequest,
  ): Promise<ProductResponse> {
    const response =
      await apiClient.post<ProductResponse>(
        '/products',
        data,
      )

    return response.data
  },

  // Update an existing product
  async updateProduct(
    id: string,
    data: UpdateProductRequest,
  ): Promise<ProductResponse> {
    const response =
      await apiClient.put<ProductResponse>(
        `/products/${encodeURIComponent(id)}`,
        data,
      )

    return response.data
  },

  // Soft delete a product
  async deleteProduct(
    id: string,
  ): Promise<DeleteProductResponse> {
    const response =
      await apiClient.delete<DeleteProductResponse>(
        `/products/${encodeURIComponent(id)}`,
      )

    return response.data
  },
}

export default productService
