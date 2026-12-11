export const API_CONFIG = {
  BASE_URL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:5001/api',

  TIMEOUT: 15000,
}

export const API_ENDPOINTS = {
  HEALTH: '/health',

  AUTH: {
    LOGIN: '/auth/login',
    ME: '/auth/me',
  },
}

export const STORAGE_KEYS = {
  TOKEN: 'ceyloncart_seller_token',
}