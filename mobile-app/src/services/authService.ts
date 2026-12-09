import apiClient from "./apiClient";

import { API_ENDPOINTS } from "../config/api";

import {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  UserResponse,
} from "../types/auth";

export const authService = {
  async login(
    data: LoginRequest
  ): Promise<AuthResponse> {
    const response =
      await apiClient.post<AuthResponse>(
        API_ENDPOINTS.AUTH.LOGIN,
        data
      );

    return response.data;
  },

  async register(
    data: RegisterRequest
  ): Promise<RegisterResponse> {
    const response =
      await apiClient.post<RegisterResponse>(
        API_ENDPOINTS.AUTH.REGISTER,
        data
      );

    return response.data;
  },

  async getCurrentUser(): Promise<UserResponse> {
    const response =
      await apiClient.get<UserResponse>(
        API_ENDPOINTS.AUTH.ME
      );

    return response.data;
  },
};

export default authService;