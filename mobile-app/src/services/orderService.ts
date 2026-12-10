
import apiClient from "./apiClient";

import type {
  Order,
  SellerOrder,
  OrderResponse,
  OrderListResponse,
  OrderStats,
  OrderStatsResponse,
  OrderFilters,
  CreateOrderRequest,
  CancelOrderRequest,
} from "../types/order";

type ApiSellerOrder = Omit<SellerOrder, "total"> & {
  total?: number;
  totalAmount?: number;
};

type ApiOrder = Omit<Order, "total" | "sellerOrders"> & {
  total?: number;
  totalAmount?: number;
  sellerOrders: ApiSellerOrder[];
};

type ApiOrderResponse = Omit<
  OrderResponse,
  "order" | "data"
> & {
  order?: ApiOrder;
  data?: ApiOrder;
};

type ApiOrderListResponse = Omit<
  OrderListResponse,
  "orders" | "data"
> & {
  orders?: ApiOrder[];
  data?: ApiOrder[];
};

// Validate Monetary Amount

function normalizeAmount(
  amount: unknown
): number {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    throw new Error(
      "Invalid order amount received from server."
    );
  }

  return amount;
}

// Normalize Seller Order

function normalizeSellerOrder(
  sellerOrder: ApiSellerOrder
): SellerOrder {
  if (
    !sellerOrder?._id ||
    !Array.isArray(sellerOrder.items)
  ) {
    throw new Error(
      "Invalid seller order response."
    );
  }

  return {
    ...sellerOrder,

    total: normalizeAmount(
      sellerOrder.totalAmount ??
        sellerOrder.total
    ),
  };
}

// Normalize Backend Order

function normalizeOrder(
  order: ApiOrder
): Order {
  if (
    !order?._id ||
    !order.orderNumber ||
    !order.shippingAddress ||
    !Array.isArray(order.sellerOrders)
  ) {
    throw new Error(
      "Invalid order response."
    );
  }

  return {
    ...order,

    total: normalizeAmount(
      order.totalAmount ?? order.total
    ),

    sellerOrders: order.sellerOrders.map(
      normalizeSellerOrder
    ),

    shippingAddress: {
      ...order.shippingAddress,

      province:
        order.shippingAddress.province ?? "",
    },
  };
}

// Extract Single Order

function extractOrder(
  response: ApiOrderResponse
): Order {
  const order =
    response.order ?? response.data;

  if (!response.success || !order) {
    throw new Error(
      response.message ||
        "Unexpected order API response."
    );
  }

  return normalizeOrder(order);
}

// Order API Service

export const orderService = {

  // Create New Order

  async createOrder(
    payload: CreateOrderRequest
  ): Promise<Order> {
    const response =
      await apiClient.post<ApiOrderResponse>(
        "/orders",
        payload
      );

    return extractOrder(response.data);
  },

  // Get Customer Orders

  async getMyOrders(
    filters: OrderFilters = {}
  ): Promise<OrderListResponse> {
    const response =
      await apiClient.get<ApiOrderListResponse>(
        "/orders/my-orders",
        {
          params: {
            page: 1,
            limit: 10,
            ...filters,
          },
        }
      );

    const result = response.data;

    const rawOrders =
      result.orders ?? result.data;

    if (
      !result.success ||
      !Array.isArray(rawOrders)
    ) {
      throw new Error(
        result.message ||
          "Unable to load orders."
      );
    }

    const orders =
      rawOrders.map(normalizeOrder);

    return {
      ...result,
      orders,
      data: orders,
    };
  },

  // Get Single Order Details

  async getOrderById(
    orderId: string
  ): Promise<Order> {
    if (!orderId) {
      throw new Error(
        "Order ID is required."
      );
    }

    const response =
      await apiClient.get<ApiOrderResponse>(
        `/orders/my-orders/${encodeURIComponent(
          orderId
        )}`
      );

    return extractOrder(response.data);
  },

  // Get Customer Order Statistics

  async getMyOrderStats(): Promise<OrderStats> {
    const response =
      await apiClient.get<OrderStatsResponse>(
        "/orders/my-orders/stats"
      );

    const result = response.data;

    const stats =
      result.stats ?? result.data;

    if (!result.success || !stats) {
      throw new Error(
        result.message ||
          "Unable to load order statistics."
      );
    }

    return stats;
  },

  // Cancel Seller Order

  async cancelSellerOrder(
    orderId: string,
    sellerOrderId: string,
    reason: string
  ): Promise<Order> {
    if (!orderId || !sellerOrderId) {
      throw new Error(
        "Order ID and Seller Order ID are required."
      );
    }

    const cancellationReason = reason.trim();

    if (!cancellationReason) {
      throw new Error(
        "Cancellation reason is required."
      );
    }

    const payload: CancelOrderRequest = {
      reason: cancellationReason,
    };

    const response =
      await apiClient.patch<ApiOrderResponse>(
        `/orders/my-orders/${encodeURIComponent(
          orderId
        )}/${encodeURIComponent(
          sellerOrderId
        )}/cancel`,
        payload
      );

    return extractOrder(response.data);
  },
};

export default orderService;
