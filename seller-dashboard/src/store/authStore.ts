import { create } from 'zustand'
import axios from 'axios'

import { authService } from '../services/authService'
import { STORAGE_KEYS } from '../config/api'

import type {
  Seller,
  LoginRequest,
} from '../types/auth'

interface AuthState {
  user: Seller | null
  token: string | null

  isAuthenticated: boolean
  isInitialized: boolean
  isLoading: boolean

  error: string | null

  login: (
    credentials: LoginRequest,
  ) => Promise<boolean>

  initialize: () => Promise<void>
  logout: () => void
  clearError: () => void
}

let requestVersion = 0

const getErrorMessage = (
  error: unknown,
): string => {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      (error.response
        ? 'Authentication failed.'
        : 'Unable to connect to the server.')
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong.'
}

export const useAuthStore = create<AuthState>(
  (set, get) => ({
    user: null,
    token: null,

    isAuthenticated: false,
    isInitialized: false,
    isLoading: false,

    error: null,

    login: async (credentials) => {
      if (get().isLoading) {
        return false
      }

      const version = ++requestVersion

      localStorage.removeItem(
        STORAGE_KEYS.TOKEN,
      )

      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: true,
        error: null,
      })

      try {
        const response =
          await authService.login(credentials)

        if (version !== requestVersion) {
          return false
        }

        if (
          !response.success ||
          !response.token ||
          !response.user
        ) {
          throw new Error(
            response.message || 'Login failed.',
          )
        }

        if (response.user.role !== 'seller') {
          throw new Error(
            'Access denied. Please use a seller account.',
          )
        }

        localStorage.setItem(
          STORAGE_KEYS.TOKEN,
          response.token,
        )

        set({
          user: response.user,
          token: response.token,
          isAuthenticated: true,
          isInitialized: true,
          isLoading: false,
          error: null,
        })

        return true
      } catch (error) {
        if (version !== requestVersion) {
          return false
        }

        localStorage.removeItem(
          STORAGE_KEYS.TOKEN,
        )

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitialized: true,
          isLoading: false,
          error: getErrorMessage(error),
        })

        return false
      }
    },

    initialize: async () => {
      if (
        get().isInitialized ||
        get().isLoading
      ) {
        return
      }

      const version = ++requestVersion

      const token = localStorage.getItem(
        STORAGE_KEYS.TOKEN,
      )

      if (!token) {
        set({
          isInitialized: true,
          isAuthenticated: false,
        })

        return
      }

      set({
        isLoading: true,
        error: null,
      })

      try {
        const response =
          await authService.getProfile()

        if (version !== requestVersion) {
          return
        }

        if (
          !response.success ||
          !response.user ||
          response.user.role !== 'seller' ||
          response.user.isActive === false
        ) {
          throw new Error(
            'Invalid seller session.',
          )
        }

        set({
          user: response.user,
          token,
          isAuthenticated: true,
          isInitialized: true,
          isLoading: false,
        })
      } catch {
        if (version !== requestVersion) {
          return
        }

        localStorage.removeItem(
          STORAGE_KEYS.TOKEN,
        )

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitialized: true,
          isLoading: false,
          error: null,
        })
      }
    },

    logout: () => {
      requestVersion++

      localStorage.removeItem(
        STORAGE_KEYS.TOKEN,
      )

      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isInitialized: true,
        isLoading: false,
        error: null,
      })
    },

    clearError: () => {
      set({ error: null })
    },
  }),
)