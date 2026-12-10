import apiClient from "./apiClient";
import { User } from "../types/auth";

export interface UpdateProfileRequest {
  name: string;
  phone: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ProfileResponse {
  success: boolean;
  message?: string;
  user: User;
}

export interface PasswordResponse {
  success: boolean;
  message?: string;
}

export const profileService = {
  async getProfile(): Promise<ProfileResponse> {
    const response =
      await apiClient.get<ProfileResponse>(
        "/auth/me"
      );

    return response.data;
  },

  async updateProfile(
    data: UpdateProfileRequest
  ): Promise<ProfileResponse> {
    const response =
      await apiClient.put<ProfileResponse>(
        "/auth/profile",
        data
      );

    return response.data;
  },

  async changePassword(
    data: ChangePasswordRequest
  ): Promise<PasswordResponse> {
    const response =
      await apiClient.put<PasswordResponse>(
        "/auth/change-password",
        data
      );

    return response.data;
  },
};

export default profileService;