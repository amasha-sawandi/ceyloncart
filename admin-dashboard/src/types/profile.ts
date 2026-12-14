import type { Admin } from './auth'

export interface UpdateProfileRequest {
  name: string
  phone: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface UpdateProfileResponse {
  success: boolean
  message?: string
  user: Admin
}

export interface ChangePasswordResponse {
  success: boolean
  message?: string
}
