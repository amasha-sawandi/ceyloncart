
import { create } from "zustand";
import axios from "axios";

import { cartService } from "../services/cartService";

import type {
  Cart,
  CartItem,
  CartSummary,
} from "../types/cart";

import {
  calculateCartSummary,
} from "../utils/cartUtils";

interface CartState {
  cart: Cart | null;
  items: CartItem[];
  summary: CartSummary;

  isLoading: boolean;
  isUpdating: boolean;
  isInitialized: boolean;

  error: string | null;

  fetchCart: () => Promise<void>;

  addToCart: (
    productId: string,
    quantity?: number
  ) => Promise<boolean>;

  updateQuantity: (
    productId: string,
    quantity: number
  ) => Promise<boolean>;

  removeFromCart: (
    productId: string
  ) => Promise<boolean>;

  clearCart: () => Promise<boolean>;

  clearError: () => void;
  resetCart: () => void;

  isInCart: (productId: string) => boolean;

  getItemQuantity: (
    productId: string
  ) => number;
}

const emptySummary: CartSummary = {
  totalItems: 0,
  totalQuantity: 0,
  subtotal: 0,
  totalDiscount: 0,
};

// Prevent outdated requests from restoring old cart data
let requestVersion = 0;

// Extract API error message
const getErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

// Prepare cart state
const prepareCartState = (cart: Cart) => {
  const items = cart.items || [];

  return {
    cart,
    items,
    summary: calculateCartSummary(items),
    isInitialized: true,
    error: null,
  };
};

export const useCartStore = create<CartState>(
  (set, get) => ({

    // Initial State
    cart: null,
    items: [],
    summary: { ...emptySummary },

    isLoading: false,
    isUpdating: false,
    isInitialized: false,

    error: null,

    // Fetch Shopping Cart
    fetchCart: async () => {
      if (get().isUpdating || get().isLoading) {
        return;
      }

      const version = ++requestVersion;

      set({
        isLoading: true,
        error: null,
      });

      try {
        const cart = await cartService.getCart();

        if (version === requestVersion) {
          set(prepareCartState(cart));
        }
      } catch (error) {
        if (version === requestVersion) {
          set({
            error: getErrorMessage(
              error,
              "Unable to load shopping cart."
            ),
          });
        }
      } finally {
        if (version === requestVersion) {
          set({ isLoading: false });
        }
      }
    },

    // Add Product to Cart
    addToCart: async (
      productId,
      quantity = 1
    ) => {
      if (get().isUpdating || get().isLoading) {
        return false;
      }

      const version = ++requestVersion;

      set({
        isUpdating: true,
        error: null,
      });

      try {
        const cart =
          await cartService.addToCart(
            productId,
            quantity
          );

        if (version !== requestVersion) {
          return false;
        }

        set(prepareCartState(cart));

        return true;
      } catch (error) {
        if (version === requestVersion) {
          set({
            error: getErrorMessage(
              error,
              "Unable to add product to cart."
            ),
          });
        }

        return false;
      } finally {
        if (version === requestVersion) {
          set({ isUpdating: false });
        }
      }
    },

    // Update Product Quantity
    updateQuantity: async (
      productId,
      quantity
    ) => {
      if (get().isUpdating || get().isLoading) {
        return false;
      }

      if (
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        set({
          error: "Quantity must be at least 1.",
        });

        return false;
      }

      const version = ++requestVersion;

      set({
        isUpdating: true,
        error: null,
      });

      try {
        const cart =
          await cartService.updateQuantity(
            productId,
            quantity
          );

        if (version !== requestVersion) {
          return false;
        }

        set(prepareCartState(cart));

        return true;
      } catch (error) {
        if (version === requestVersion) {
          set({
            error: getErrorMessage(
              error,
              "Unable to update quantity."
            ),
          });
        }

        return false;
      } finally {
        if (version === requestVersion) {
          set({ isUpdating: false });
        }
      }
    },

    // Remove Product from Cart
    removeFromCart: async (productId) => {
      if (get().isUpdating || get().isLoading) {
        return false;
      }

      const version = ++requestVersion;

      set({
        isUpdating: true,
        error: null,
      });

      try {
        const cart =
          await cartService.removeFromCart(
            productId
          );

        if (version !== requestVersion) {
          return false;
        }

        set(prepareCartState(cart));

        return true;
      } catch (error) {
        if (version === requestVersion) {
          set({
            error: getErrorMessage(
              error,
              "Unable to remove product."
            ),
          });
        }

        return false;
      } finally {
        if (version === requestVersion) {
          set({ isUpdating: false });
        }
      }
    },

    // Clear Shopping Cart
    clearCart: async () => {
      if (get().isUpdating || get().isLoading) {
        return false;
      }

      const version = ++requestVersion;

      set({
        isUpdating: true,
        error: null,
      });

      try {
        const cart =
          await cartService.clearCart();

        if (version !== requestVersion) {
          return false;
        }

        set(prepareCartState(cart));

        return true;
      } catch (error) {
        if (version === requestVersion) {
          set({
            error: getErrorMessage(
              error,
              "Unable to clear shopping cart."
            ),
          });
        }

        return false;
      } finally {
        if (version === requestVersion) {
          set({ isUpdating: false });
        }
      }
    },

    // Clear Error
    clearError: () => {
      set({ error: null });
    },

    // Reset Local Cart State
    resetCart: () => {
      requestVersion += 1;

      set({
        cart: null,
        items: [],
        summary: { ...emptySummary },

        isLoading: false,
        isUpdating: false,
        isInitialized: false,

        error: null,
      });
    },

    // Check Product Availability in Cart
    isInCart: (productId) => {
      return get().items.some(
        (item) =>
          item.product?._id === productId
      );
    },

    // Get Product Quantity in Cart
    getItemQuantity: (productId) => {
      const item = get().items.find(
        (item) =>
          item.product?._id === productId
      );

      return item?.quantity || 0;
    },
  })
);
