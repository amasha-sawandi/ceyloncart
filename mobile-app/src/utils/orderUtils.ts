
import type {
  Order,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  SellerOrder,
} from "../types/order";

// Order Status Labels

export function getOrderStatusLabel(
  status: OrderStatus
): string {
  const labels: Record<OrderStatus, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    partially_cancelled: "Partially Cancelled",
  };

  return labels[status] || status;
}

// Order Status Colors

export function getOrderStatusColor(
  status: OrderStatus
): string {
  const colors: Record<OrderStatus, string> = {
    pending: "#D97706",
    confirmed: "#2563EB",
    processing: "#7C3AED",
    shipped: "#0891B2",
    delivered: "#16A34A",
    cancelled: "#DC2626",
    partially_cancelled: "#EA580C",
  };

  return colors[status] || "#6B7280";
}

// Payment Status Labels

export function getPaymentStatusLabel(
  status: PaymentStatus
): string {
  const labels: Record<PaymentStatus, string> = {
    pending: "Payment Pending",
    processing: "Processing",
    paid: "Paid",
    failed: "Payment Failed",
    cancelled: "Cancelled",
    partially_refunded: "Partially Refunded",
    refunded: "Refunded",
    chargedback: "Charged Back",
  };

  return labels[status] || status;
}

// Payment Status Colors

export function getPaymentStatusColor(
  status: PaymentStatus
): string {
  const colors: Record<PaymentStatus, string> = {
    pending: "#D97706",
    processing: "#2563EB",
    paid: "#16A34A",
    failed: "#DC2626",
    cancelled: "#DC2626",
    partially_refunded: "#EA580C",
    refunded: "#0891B2",
    chargedback: "#DC2626",
  };

  return colors[status] || "#6B7280";
}

// Payment Method Label

export function getPaymentMethodLabel(
  method: PaymentMethod
): string {
  switch (method) {
    case "cod":
      return "Cash on Delivery";

    case "card":
      return "Credit / Debit Card";

    default:
      return "Unknown Payment Method";
  }
}

// Format Order Date

export function formatOrderDate(
  date: string
): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString(
    "en-LK",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
    }
  );
}

// Format Order Date and Time

export function formatOrderDateTime(
  date: string
): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Calculate Total Order Quantity

export function getOrderTotalQuantity(
  order: Order
): number {
  return (order.sellerOrders || []).reduce(
    (total, sellerOrder) =>
      total +
      (sellerOrder.items || []).reduce(
        (quantity, item) =>
          quantity + item.quantity,
        0
      ),
    0
  );
}

// Calculate Total Products

export function getOrderTotalProducts(
  order: Order
): number {
  return (order.sellerOrders || []).reduce(
    (total, sellerOrder) =>
      total + (sellerOrder.items || []).length,
    0
  );
}

// Calculate Total Shipping Fee

export function getOrderShippingFee(
  order: Order
): number {
  if (
    typeof order.shippingFee === "number" &&
    Number.isFinite(order.shippingFee)
  ) {
    return order.shippingFee;
  }

  return (order.sellerOrders || []).reduce(
    (total, sellerOrder) =>
      total + (sellerOrder.shippingFee || 0),
    0
  );
}

// Get Order Total

export function getOrderTotal(
  order: Order
): number {
  const amount = order.totalAmount ?? order.total;

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Invalid order total.");
  }

  return amount;
}

// Get Seller Order Total

export function getSellerOrderTotal(
  sellerOrder: SellerOrder
): number {
  const amount =
    sellerOrder.totalAmount ?? sellerOrder.total;

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Invalid seller order total.");
  }

  return amount;
}

// Get Seller Name

export function getOrderSellerName(
  sellerOrder: SellerOrder
): string {
  if (
    sellerOrder.seller &&
    typeof sellerOrder.seller === "object"
  ) {
    return sellerOrder.seller.name || "Seller";
  }

  return "CeylonCart Seller";
}

// Check Customer Cancellation Eligibility

export function canCancelSellerOrder(
  order: Order,
  sellerOrder: SellerOrder
): boolean {
  const allowedStatuses: OrderStatus[] = [
    "pending",
    "confirmed",
  ];

  const paymentStatus =
    sellerOrder.paymentStatus ??
    order.paymentStatus;

  return (
    order.paymentMethod === "cod" &&
    order.paymentStatus === "pending" &&
    paymentStatus === "pending" &&
    allowedStatuses.includes(sellerOrder.status)
  );
}

// Order Tracking Steps

export const ORDER_TRACKING_STEPS = [
  {
    status: "pending",
    label: "Order Placed",
    description: "Your order has been received.",
  },
  {
    status: "confirmed",
    label: "Confirmed",
    description: "The seller confirmed your order.",
  },
  {
    status: "processing",
    label: "Processing",
    description: "Your order is being prepared.",
  },
  {
    status: "shipped",
    label: "Shipped",
    description: "Your order is on its way.",
  },
  {
    status: "delivered",
    label: "Delivered",
    description: "Your order has been delivered.",
  },
] as const;

// Get Current Tracking Step

export function getOrderTrackingIndex(
  status: OrderStatus
): number {
  return ORDER_TRACKING_STEPS.findIndex(
    (step) => step.status === status
  );
}

// Check Completed Tracking Step

export function isTrackingStepCompleted(
  currentStatus: OrderStatus,
  stepStatus: OrderStatus
): boolean {
  const currentIndex =
    getOrderTrackingIndex(currentStatus);

  const stepIndex =
    getOrderTrackingIndex(stepStatus);

  return (
    currentIndex >= 0 &&
    stepIndex >= 0 &&
    stepIndex <= currentIndex
  );
}
