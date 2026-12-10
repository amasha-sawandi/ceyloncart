
import { create } from "zustand";

import { wishlistService } from "../services/wishlistService";
import { useCartStore } from "./cartStore";

import type {
  Wishlist,
  WishlistItem,
  WishlistSummary,
} from "../types/wishlist";

interface WishlistState {
  wishlist: Wishlist | null;
  items: WishlistItem[];
  summary: WishlistSummary;

  isLoading: boolean;
  isUpdating: boolean;
  isInitialized: boolean;
  error: string | null;

  fetchWishlist: () => Promise<void>;

  addToWishlist: (
    productId: string
  ) => Promise<boolean>;

  removeFromWishlist: (
    productId: string
  ) => Promise<boolean>;

  toggleWishlist: (
    productId: string
  ) => Promise<boolean>;

  moveToCart: (
    productId: string
  ) => Promise<boolean>;

  clearWishlist: () => Promise<boolean>;

  isWishlisted: (productId: string) => boolean;

  resetWishlist: () => void;

  clearError: () => void;
}

const emptySummary: WishlistSummary = {
  totalItems: 0,
  availableItems: 0,
  unavailableItems: 0,
};

let requestVersion = 0;

function calculateSummary(
  items: WishlistItem[]
): WishlistSummary {
  const availableItems = items.filter(
    (item) =>
      item.product &&
      item.product.stock > 0 &&
      item.product.isActive &&
      item.product.status === "approved"
  ).length;

  return {
    totalItems: items.length,
    availableItems,
    unavailableItems:
      items.length - availableItems,
  };
}

function prepareWishlistState(
  wishlist: Wishlist
) {
  const items = wishlist.items.filter(
    (item) => item.product && item.product._id
  );

  return {
    wishlist,
    items,
    summary: calculateSummary(items),
    isInitialized: true,
    error: null,
  };
}

function getErrorMessage(error: unknown): string {
  const apiError = error as {
    response?: {
      data?: {
        message?: string;
      };
    };
    message?: string;
  };

  return (
    apiError?.response?.data?.message ||
    apiError?.message ||
    "Something went wrong. Please try again."
  );
}

export const useWishlistStore =
  create<WishlistState>((set, get) => {
    const runMutation = async (
      action: () => Promise<Wishlist>,
      refreshCart = false
    ): Promise<boolean> => {
      if (get().isUpdating || get().isLoading) {
        return false;
      }

      const version = ++requestVersion;

      set({
        isUpdating: true,
        error: null,
      });

      try {
        const wishlist = await action();

        if (version !== requestVersion) {
          return false;
        }

        set(prepareWishlistState(wishlist));

        if (refreshCart) {
          await useCartStore.getState().fetchCart();
        }

        return version === requestVersion;
      } catch (error) {
        if (version === requestVersion) {
          set({
            error: getErrorMessage(error),
          });
        }

        return false;
      } finally {
        if (version === requestVersion) {
          set({
            isUpdating: false,
          });
        }
      }
    };

    return {
      wishlist: null,
      items: [],
      summary: { ...emptySummary },

      isLoading: false,
      isUpdating: false,
      isInitialized: false,
      error: null,

      // Fetch customer wishlist
      fetchWishlist: async () => {
        if (get().isLoading || get().isUpdating) {
          return;
        }

        const version = ++requestVersion;

        set({
          isLoading: true,
          error: null,
        });

        try {
          const wishlist =
            await wishlistService.getWishlist();

          if (version !== requestVersion) {
            return;
          }

          set(prepareWishlistState(wishlist));
        } catch (error) {
          if (version === requestVersion) {
            set({
              error: getErrorMessage(error),
              isInitialized: true,
            });
          }
        } finally {
          if (version === requestVersion) {
            set({
              isLoading: false,
            });
          }
        }
      },

      // Add product
      addToWishlist: async (productId) => {
        return runMutation(() =>
          wishlistService.addToWishlist(productId)
        );
      },

      // Remove product
      removeFromWishlist: async (productId) => {
        return runMutation(() =>
          wishlistService.removeFromWishlist(
            productId
          )
        );
      },

      // Toggle product heart
      toggleWishlist: async (productId) => {
        if (!get().isInitialized) {
          await get().fetchWishlist();

          if (
            !get().isInitialized ||
            get().error
          ) {
            return false;
          }
        }

        if (get().isWishlisted(productId)) {
          return get().removeFromWishlist(
            productId
          );
        }

        return get().addToWishlist(productId);
      },

      // Move product to shopping cart
      moveToCart: async (productId) => {
        return runMutation(
          () =>
            wishlistService.moveToCart(productId),
          true
        );
      },

      // Clear all wishlist items
      clearWishlist: async () => {
        return runMutation(() =>
          wishlistService.clearWishlist()
        );
      },

      // Check whether product is saved
      isWishlisted: (productId) => {
        return get().items.some(
          (item) =>
            item.product?._id === productId
        );
      },

      // Reset local wishlist on logout
      resetWishlist: () => {
        requestVersion++;

        set({
          wishlist: null,
          items: [],
          summary: { ...emptySummary },
          isLoading: false,
          isUpdating: false,
          isInitialized: false,
          error: null,
        });
      },

      // Clear error message
      clearError: () => {
        set({
          error: null,
        });
      },
    };
  });
