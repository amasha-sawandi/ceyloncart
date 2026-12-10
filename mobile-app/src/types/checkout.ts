
import type {
  PaymentMethod,
  ShippingAddress,
  Order,
} from "./order";

import type { CartItem } from "./cart";

export interface CheckoutSellerGroup {
  sellerId: string;
  sellerName: string;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
}

export interface CheckoutSummary {
  totalProducts: number;
  totalQuantity: number;
  totalSellers: number;
  subtotal: number;
  totalDiscount: number;
  shippingFee: number;
  grandTotal: number;
  currency: string;
}

export interface CheckoutFormData {
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  notes: string;
}

export type ShippingAddressErrors = Partial<
  Record<keyof ShippingAddress, string>
>;

export interface CheckoutValidationResult {
  isValid: boolean;
  errors: ShippingAddressErrors;
  message?: string;
}

export interface CheckoutActionResult {
  success: boolean;
  message: string;
  order?: Order;
}

export interface PaymentMethodOption {
  id: PaymentMethod;
  title: string;
  description: string;
  enabled: boolean;
}

export type CheckoutStep =
  | "address"
  | "payment"
  | "review"
  | "success";
