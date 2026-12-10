
export type PaymentMethod = "cod" | "card";

export type PaymentStatus =
  | "pending"
  | "processing"
  | "paid"
  | "failed"
  | "cancelled"
  | "partially_refunded"
  | "refunded"
  | "chargedback";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "partially_cancelled";

export interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  district: string;
  province: string;
  postalCode: string;
  country?: string;
}

export interface OrderCustomer {
  _id: string;
  name: string;
  email: string;
  phone?: string;
}

export interface OrderSeller {
  _id: string;
  name: string;
  email?: string;
  profileImage?: string;
}

export interface OrderItem {
  _id?: string;

  product:
    | string
    | {
        _id: string;
        name: string;
        images?: string[];
      };

  name: string;
  image?: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface SellerOrder {
  _id: string;
  seller: string | OrderSeller;
  items: OrderItem[];

  subtotal: number;
  shippingFee: number;

  total: number;
  totalAmount?: number;

  status: OrderStatus;
  paymentStatus?: PaymentStatus;

  trackingNumber?: string;
  cancellationReason?: string;

  confirmedAt?: string;
  processingAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
}

export interface Order {
  _id: string;
  orderNumber: string;

  customer: string | OrderCustomer;

  sellerOrders: SellerOrder[];

  shippingAddress: ShippingAddress;

  subtotal: number;
  shippingFee?: number;

  total: number;
  totalAmount?: number;

  currency: string;

  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;

  notes?: string;

  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderRequest {
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface CancelOrderRequest {
  reason: string;
}

export interface OrderFilters {
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  page?: number;
  limit?: number;
}

export interface OrderPagination {
  currentPage: number;
  limit: number;
  totalOrders: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface OrderResponse {
  success: boolean;
  message?: string;
  order?: Order;
  data?: Order;
}

export interface OrderListResponse {
  success: boolean;
  message?: string;
  count?: number;
  orders?: Order[];
  data?: Order[];
  pagination?: OrderPagination;
}

export interface OrderStats {
  totalOrders: number;
  pendingOrders?: number;
  confirmedOrders?: number;
  processingOrders?: number;
  shippedOrders?: number;
  deliveredOrders?: number;
  cancelledOrders?: number;
  totalSpent?: number;
}

export interface OrderStatsResponse {
  success: boolean;
  message?: string;
  stats?: OrderStats;
  data?: OrderStats;
}

export interface OrderActionResult {
  success: boolean;
  message: string;
  order?: Order;
}
