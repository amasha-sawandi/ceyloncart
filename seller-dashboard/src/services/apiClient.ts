import axios from 'axios'
import {
  API_CONFIG,
  STORAGE_KEYS,
} from '../config/api'

const apiClient = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,

  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(
      STORAGE_KEYS.TOKEN,
    )

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`
    }

    return config
  },

  (error) => Promise.reject(error),
)

apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    return Promise.reject(error)
  },
)

export default apiClient