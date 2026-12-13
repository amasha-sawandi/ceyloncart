export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'partially_shipped'
  | 'shipped'
  | 'partially_delivered'
  | 'delivered'
  | 'partially_cancelled'
  | 'cancelled'
  | 'completed'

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

export interface UserReference {
  _id: string
  name: string
  email?: string
  phone?: string
  profileImage?: string
}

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
  seller: UserReference | string | null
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
  customer: UserReference | string | null
  sellerOrders: SellerOrder[]
  shippingAddress: ShippingAddress
  subtotal: number
  shippingFee: number
  totalAmount: number
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: PaymentMethod
  currency: string
  createdAt: string
  updatedAt: string
}

export interface OrderStats {
  totalOrders: number
  grossOrderValue: number
  deliveredOrderValue: number
  cancelledOrderValue: number
  activeOrderValue: number
  orderStatuses: Record<string, number>
  paymentStatuses: Record<string, number>
  paymentMethods: Record<string, number>
  sellerOrderStatuses: Record<string, number>
  currency: string
}

export interface OrderPagination {
  currentPage: number
  totalPages: number
  totalOrders: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface OrderFilters {
  search?: string
  status?: OrderStatus
  paymentStatus?: PaymentStatus
  paymentMethod?: PaymentMethod
  page?: number
  limit?: number
}

export interface OrdersResponse {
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
  stats: OrderStats
}
