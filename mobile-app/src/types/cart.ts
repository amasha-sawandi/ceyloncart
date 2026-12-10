
import type { Product } from "./product";

export interface CartItem {
  _id?: string;
  product: Product;
  quantity: number;
  unitPrice?: number;
  totalPrice?: number;
  addedAt?: string;
}

export interface Cart {
  _id: string;
  customer?: string;
  items: CartItem[];
  subtotal?: number;
  totalItems?: number;
  totalQuantity?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddToCartRequest {
  productId: string;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

export interface CartResponse {
  success: boolean;
  message?: string;
  data: Cart;
}

export interface CartSummary {
  totalItems: number;
  totalQuantity: number;
  subtotal: number;
  totalDiscount: number;
}
