import apiClient from './apiClient'

import type { ProfileResponse } from '../types/auth'

import type {
  UpdateProfileRequest,
  UpdateProfileResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
} from '../types/profile'

export const getProfile = async (): Promise<ProfileResponse> => {
  const response =
    await apiClient.get<ProfileResponse>('/auth/me')

  return response.data
}

export const updateProfile = async (
  data: UpdateProfileRequest,
): Promise<UpdateProfileResponse> => {
  const response =
    await apiClient.put<UpdateProfileResponse>(
      '/auth/profile',
      data,
    )

  return response.data
}

export const changePassword = async (
  data: ChangePasswordRequest,
): Promise<ChangePasswordResponse> => {
  const response =
    await apiClient.put<ChangePasswordResponse>(
      '/auth/change-password',
      data,
    )

  return response.data
}

const profileService = {
  getProfile,
  updateProfile,
  changePassword,
}

export default profileService