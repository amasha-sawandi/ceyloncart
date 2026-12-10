
import type {
  CartItem,
  CartSummary,
} from "../types/cart";

import {
  getProductPrice,
  isProductInStock,
} from "./productUtils";

// Calculate individual cart item total
export const getCartItemTotal = (
  item: CartItem
): number => {
  return (
    getProductPrice(item.product) *
    item.quantity
  );
};

// Calculate individual item discount
export const getCartItemDiscount = (
  item: CartItem
): number => {
  const originalPrice = item.product.price;
  const sellingPrice = getProductPrice(item.product);

  return (
    Math.max(0, originalPrice - sellingPrice) *
    item.quantity
  );
};

// Calculate total cart summary
export const calculateCartSummary = (
  items: CartItem[]
): CartSummary => {
  return items.reduce<CartSummary>(
    (summary, item) => {
      summary.totalItems += 1;
      summary.totalQuantity += item.quantity;
      summary.subtotal += getCartItemTotal(item);
      summary.totalDiscount +=
        getCartItemDiscount(item);

      return summary;
    },
    {
      totalItems: 0,
      totalQuantity: 0,
      subtotal: 0,
      totalDiscount: 0,
    }
  );
};

// Check cart item availability
export const isCartItemAvailable = (
  item: CartItem
): boolean => {
  return (
    isProductInStock(item.product) &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    item.quantity <= item.product.stock
  );
};

// Check whether quantity can be increased
export const canIncreaseQuantity = (
  item: CartItem
): boolean => {
  return (
    isProductInStock(item.product) &&
    item.quantity < item.product.stock
  );
};
