import apiClient from './apiClient'

import type {
  UpdateProfileRequest,
  ChangePasswordRequest,
  UpdateProfileResponse,
  ChangePasswordResponse,
} from '../types/profile'

export const profileService = {
  async updateProfile(data: UpdateProfileRequest) {
    const response =
      await apiClient.put<UpdateProfileResponse>(
        '/auth/profile',
        data
      )

    return response.data
  },

  async changePassword(data: ChangePasswordRequest) {
    const response =
      await apiClient.put<ChangePasswordResponse>(
        '/auth/change-password',
        data
      )

    return response.data
  },
}

export default profileService
