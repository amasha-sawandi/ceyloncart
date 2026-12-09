export const API_CONFIG = {
  BASE_URL:
    process.env.EXPO_PUBLIC_API_URL ||
    "http://localhost:5001/api",

  TIMEOUT: 15000,
} as const;

export const API_ENDPOINTS = {
  HEALTH: "/health",

  AUTH: {
    REGISTER: "/auth/register",
    LOGIN: "/auth/login",
    ME: "/auth/me",
  },

  CATEGORIES: "/categories",

  PRODUCTS: "/products",

  CART: "/cart",

  WISHLIST: "/wishlist",

  ORDERS: {
    CREATE: "/orders",
    MY_ORDERS: "/orders/my-orders",
    STATS: "/orders/my-orders/stats",
  },

  PAYMENTS: {
    MY_PAYMENTS: "/payments/my-payments",
    ONLINE: "/payments/online",
  },

  REVIEWS: {
    CREATE: "/reviews",
    MY_REVIEWS: "/reviews/my-reviews",
    PRODUCT: "/reviews/product",
  },
} as const;