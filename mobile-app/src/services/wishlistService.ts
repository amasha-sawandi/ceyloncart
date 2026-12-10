
import apiClient from "./apiClient";

import type {
  Wishlist,
  WishlistResponse,
  AddToWishlistRequest,
} from "../types/wishlist";

function extractWishlist(
  response: WishlistResponse
): Wishlist {
  const wishlist = response.wishlist ?? response.data;

  if (
    !response.success ||
    !wishlist ||
    !Array.isArray(wishlist.items)
  ) {
    throw new Error(
      response.message ||
        "Unexpected wishlist API response."
    );
  }

  return wishlist;
}

export const wishlistService = {
  // Get customer wishlist
  async getWishlist(): Promise<Wishlist> {
    const response =
      await apiClient.get<WishlistResponse>(
        "/wishlist"
      );

    return extractWishlist(response.data);
  },

  // Add product to wishlist
  async addToWishlist(
    productId: string
  ): Promise<Wishlist> {
    const payload: AddToWishlistRequest = {
      productId,
    };

    await apiClient.post(
      "/wishlist",
      payload
    );

    return this.getWishlist();
  },

  // Remove product from wishlist
  async removeFromWishlist(
    productId: string
  ): Promise<Wishlist> {
    await apiClient.delete(
      `/wishlist/${encodeURIComponent(productId)}`
    );

    return this.getWishlist();
  },

  // Clear entire wishlist
  async clearWishlist(): Promise<Wishlist> {
    await apiClient.delete("/wishlist");

    return this.getWishlist();
  },

  // Move wishlist product to shopping cart
  async moveToCart(
    productId: string
  ): Promise<Wishlist> {
    await apiClient.post(
      `/wishlist/${encodeURIComponent(productId)}/move-to-cart`
    );

    return this.getWishlist();
  },
};
