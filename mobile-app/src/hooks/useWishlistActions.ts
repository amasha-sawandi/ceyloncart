
import { useCallback } from "react";

import { useWishlistStore } from "../store/wishlistStore";

import type { Product } from "../types/product";
import type {
  WishlistActionResult,
} from "../types/wishlist";

export function useWishlistActions() {
  const items = useWishlistStore(
    (state) => state.items
  );

  const isLoading = useWishlistStore(
    (state) => state.isLoading
  );

  const isUpdating = useWishlistStore(
    (state) => state.isUpdating
  );

  const toggleWishlist = useWishlistStore(
    (state) => state.toggleWishlist
  );

  const isWishlistBusy =
    isLoading || isUpdating;

  const isProductWishlisted = useCallback(
    (productId: string): boolean => {
      return items.some(
        (item) =>
          item.product?._id === productId
      );
    },
    [items]
  );

  const handleToggleWishlist = useCallback(
    async (
      product: Product
    ): Promise<WishlistActionResult> => {
      const store = useWishlistStore.getState();

      if (store.isLoading || store.isUpdating) {
        return {
          success: false,
          message: "Please wait a moment.",
        };
      }

      if (!product?._id) {
        return {
          success: false,
          message: "Invalid product.",
        };
      }

      const success = await toggleWishlist(
        product._id
      );

      if (!success) {
        return {
          success: false,
          message:
            useWishlistStore.getState().error ||
            "Unable to update wishlist.",
        };
      }

      const isSaved =
        useWishlistStore
          .getState()
          .isWishlisted(product._id);

      return {
        success: true,
        message: isSaved
          ? `${product.name} added to wishlist.`
          : `${product.name} removed from wishlist.`,
      };
    },
    [toggleWishlist]
  );

  return {
    items,
    isWishlistBusy,
    isProductWishlisted,
    handleToggleWishlist,
  };
}
