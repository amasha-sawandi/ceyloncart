import type { Seller } from './auth'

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
  message: string
  user: Seller
}

export interface ChangePasswordResponse {
  success: boolean
  message: string
}