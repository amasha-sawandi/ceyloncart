
import { useCallback } from "react";

import { useCartStore } from "../store/cartStore";

import type { Product } from "../types/product";

import {
  isProductInStock,
} from "../utils/productUtils";

export const useCartActions = () => {
  const isUpdating = useCartStore(
    (state) => state.isUpdating
  );

  const isLoading = useCartStore(
    (state) => state.isLoading
  );

  const addToCart = useCartStore(
    (state) => state.addToCart
  );

  const handleAddToCart = useCallback(
    async (
      product: Product,
      quantity: number = 1
    ): Promise<{
      success: boolean;
      message: string;
    }> => {
      const state = useCartStore.getState();

      if (state.isUpdating || state.isLoading) {
        return {
          success: false,
          message: "Please wait and try again.",
        };
      }

      if (!isProductInStock(product)) {
        return {
          success: false,
          message: "This product is out of stock.",
        };
      }

      if (
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > product.stock
      ) {
        return {
          success: false,
          message: "Invalid product quantity.",
        };
      }

      const success = await addToCart(
        product._id,
        quantity
      );

      if (!success) {
        return {
          success: false,
          message:
            useCartStore.getState().error ||
            "Unable to add product to cart.",
        };
      }

      return {
        success: true,
        message: "Product added to your cart.",
      };
    },
    [addToCart]
  );

  return {
    handleAddToCart,
    isCartBusy: isUpdating || isLoading,
  };
};
