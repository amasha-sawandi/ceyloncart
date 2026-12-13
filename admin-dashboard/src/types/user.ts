export type UserRole = 'customer' | 'seller' | 'admin'

export type UserStatus = 'active' | 'inactive'

export interface MarketplaceUser {
  _id: string
  name: string
  email: string
  phone?: string
  role: UserRole
  profileImage?: string
  isActive: boolean
  isVerified: boolean
  createdAt: string
  updatedAt: string
}

export interface UserStats {
  totalUsers: number
  totalCustomers: number
  totalSellers: number
  totalAdmins: number
  activeUsers: number
  inactiveUsers: number
  verifiedUsers: number
}

export interface UserPagination {
  currentPage: number
  totalPages: number
  totalUsers: number
  limit: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface UserFilters {
  search?: string
  role?: UserRole | 'all'
  status?: UserStatus | 'all'
  page?: number
  limit?: number
}

export interface UsersResponse {
  success: boolean
  message?: string
  users: MarketplaceUser[]
  pagination: UserPagination
}

export interface UserStatsResponse {
  success: boolean
  message?: string
  stats: UserStats
}

export interface UserResponse {
  success: boolean
  message?: string
  user: MarketplaceUser
}