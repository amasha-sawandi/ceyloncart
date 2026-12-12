export interface Admin {
  id: string
  name: string
  email: string
  phone?: string
  role: 'admin'
  profileImage?: string
  isActive?: boolean
  isVerified?: boolean
  createdAt?: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  success: boolean
  message?: string
  token: string
  user: Admin
}

export interface ProfileResponse {
  success: boolean
  message?: string
  user: Admin
}