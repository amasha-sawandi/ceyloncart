export type SellerOrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export type PaymentStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'partially_refunded'
  | 'refunded'

export type PaymentMethod = 'cod' | 'card'

export interface OrderItem {
  _id: string
  product: string
  name: string
  image: string
  sku: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface ShippingAddress {
  fullName: string
  phone: string
  addressLine1: string
  addressLine2?: string
  city: string
  district: string
  postalCode: string
  country: string
}

export interface SellerOrder {
  _id: string
  seller: string
  items: OrderItem[]
  subtotal: number
  shippingFee: number
  totalAmount: number
  status: SellerOrderStatus
  trackingNumber: string
  shippedAt?: string
  deliveredAt?: string
  cancelledAt?: string
  cancellationReason?: string
}

export interface Order {
  _id: string
  orderNumber: string
  shippingAddress: ShippingAddress
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  currency: string
  sellerOrders: SellerOrder[]
  createdAt: string
  updatedAt: string
}

export interface OrderPagination {
  currentPage: number
  totalPages: number
  totalOrders: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface OrderStatistics {
  totalOrders: number
  pending: number
  confirmed: number
  processing: number
  shipped: number
  delivered: number
  cancelled: number
  deliveredOrderValue: number
  currency: string
}

export interface OrderListResponse {
  success: boolean
  message?: string
  orders: Order[]
  pagination: OrderPagination
}

export interface OrderResponse {
  success: boolean
  message?: string
  order: Order
}

export interface OrderStatsResponse {
  success: boolean
  message?: string
  stats: OrderStatistics
}

export interface OrderFilters {
  status?: SellerOrderStatus
  page?: number
  limit?: number
}

export type UpdateOrderStatus =
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'

export interface UpdateOrderStatusRequest {
  status: UpdateOrderStatus
  trackingNumber?: string
}

export interface CancelOrderRequest {
  reason: string
}

export type OrderStatusFilter =
  | 'all'
  | SellerOrderStatus