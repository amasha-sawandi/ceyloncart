import { create } from 'zustand'
import axios from 'axios'

import { authService } from '../services/authService'
import { STORAGE_KEYS } from '../constants/storage'

import type {
  Admin,
  LoginRequest,
} from '../types/auth'

interface AuthState {
  user: Admin | null
  token: string | null
  isAuthenticated: boolean
  isInitialized: boolean
  isLoading: boolean
  error: string | null

  login: (credentials: LoginRequest) => Promise<boolean>
  initialize: () => Promise<void>
  logout: () => void
  clearError: () => void
}

let requestVersion = 0

function getErrorMessage(error: unknown): string {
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

  return 'Something went wrong. Please try again.'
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
      const version = ++requestVersion

      localStorage.removeItem(STORAGE_KEYS.TOKEN)

      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: true,
        error: null,
      })

      try {
        const response = await authService.login({
          email: credentials.email.trim().toLowerCase(),
          password: credentials.password,
        })

        if (version !== requestVersion) {
          return false
        }

        if (
          !response.success ||
          !response.token ||
          !response.user
        ) {
          throw new Error(
            response.message || 'Login failed.'
          )
        }

        if (response.user.role !== 'admin') {
          throw new Error(
            'Access denied. Administrator accounts only.'
          )
        }

        if (response.user.isActive === false) {
          throw new Error(
            'Your administrator account is inactive.'
          )
        }

        localStorage.setItem(
          STORAGE_KEYS.TOKEN,
          response.token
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

        localStorage.removeItem(STORAGE_KEYS.TOKEN)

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
        STORAGE_KEYS.TOKEN
      )

      if (!token) {
        set({
          isInitialized: true,
          isLoading: false,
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
          response.user.role !== 'admin' ||
          response.user.isActive === false
        ) {
          throw new Error(
            'Invalid administrator session.'
          )
        }

        set({
          user: response.user,
          token,
          isAuthenticated: true,
          isInitialized: true,
          isLoading: false,
          error: null,
        })
      } catch {
        if (version !== requestVersion) {
          return
        }

        localStorage.removeItem(
          STORAGE_KEYS.TOKEN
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
        STORAGE_KEYS.TOKEN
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
  })
)

export default useAuthStore