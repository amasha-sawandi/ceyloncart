import apiClient from './apiClient'
import { API_ENDPOINTS } from '../config/api'

import type {
  LoginRequest,
  LoginResponse,
  ProfileResponse,
} from '../types/auth'

export const authService = {
  async login(
    credentials: LoginRequest
  ): Promise<LoginResponse> {
    const response =
      await apiClient.post<LoginResponse>(
        API_ENDPOINTS.AUTH.LOGIN,
        credentials
      )

    return response.data
  },

  async getProfile(): Promise<ProfileResponse> {
    const response =
      await apiClient.get<ProfileResponse>(
        API_ENDPOINTS.AUTH.ME
      )

    return response.data
  },
}

export default authService