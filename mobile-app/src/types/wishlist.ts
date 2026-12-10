
import type { Product } from "./product";

export interface WishlistItem {
  _id?: string;
  product: Product;
  addedAt?: string;
}

export interface Wishlist {
  _id?: string;
  customer?: string;
  items: WishlistItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AddToWishlistRequest {
  productId: string;
}

export interface WishlistResponse {
  success: boolean;
  message?: string;
  wishlist?: Wishlist;
  data?: Wishlist;
}

export interface WishlistSummary {
  totalItems: number;
  availableItems: number;
  unavailableItems: number;
}

export interface WishlistActionResult {
  success: boolean;
  message: string;
}
