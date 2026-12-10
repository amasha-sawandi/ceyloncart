
import apiClient from "./apiClient";

import type {
  Cart,
  CartResponse,
  AddToCartRequest,
  UpdateCartItemRequest,
} from "../types/cart";

function extractCart(response: any): Cart {
  const cart = response.cart ?? response.data;

  if (
    !response.success ||
    !cart ||
    !Array.isArray(cart.items)
  ) {
    throw new Error(
      response.message || "Unexpected cart API response."
    );
  }

  return cart;
}

export const cartService = {
  // Get customer shopping cart
  async getCart(): Promise<Cart> {
    const response =
      await apiClient.get<CartResponse>("/cart");

    return extractCart(response.data);
  },

  // Add product to cart
  async addToCart(
    productId: string,
    quantity: number = 1
  ): Promise<Cart> {
    if (!productId) {
      throw new Error("Product ID is required.");
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid quantity.");
    }

    const payload: AddToCartRequest = {
      productId,
      quantity,
    };

    await apiClient.post("/cart", payload);

    return cartService.getCart();
  },

  // Update cart item quantity
  async updateQuantity(
    productId: string,
    quantity: number
  ): Promise<Cart> {
    if (!productId) {
      throw new Error("Product ID is required.");
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error("Invalid quantity.");
    }

    const payload: UpdateCartItemRequest = {
      quantity,
    };

    await apiClient.put(
      `/cart/${encodeURIComponent(productId)}`,
      payload
    );

    return cartService.getCart();
  },

  // Remove product from cart
  async removeFromCart(
    productId: string
  ): Promise<Cart> {
    if (!productId) {
      throw new Error("Product ID is required.");
    }

    await apiClient.delete(
      `/cart/${encodeURIComponent(productId)}`
    );

    return cartService.getCart();
  },

  // Clear entire shopping cart
  async clearCart(): Promise<Cart> {
    await apiClient.delete("/cart");

    return cartService.getCart();
  },
};
