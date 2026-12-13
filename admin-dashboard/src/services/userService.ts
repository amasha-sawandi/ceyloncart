import apiClient from './apiClient'

import type {
  UserFilters,
  UsersResponse,
  UserStatsResponse,
  UserResponse,
} from '../types/user'

export const userService = {
  async getUsers(
    filters: UserFilters = {}
  ): Promise<UsersResponse> {
    const response = await apiClient.get<UsersResponse>(
      '/users/admin/all',
      {
        params: {
          search: filters.search?.trim() || undefined,
          role: filters.role || 'all',
          status: filters.status || 'all',
          page: filters.page || 1,
          limit: filters.limit || 10,
        },
      }
    )

    return response.data
  },

  async getUserStats(): Promise<UserStatsResponse> {
    const response =
      await apiClient.get<UserStatsResponse>(
        '/users/admin/stats'
      )

    return response.data
  },

  async getUserById(
    id: string
  ): Promise<UserResponse> {
    const response = await apiClient.get<UserResponse>(
      `/users/admin/${encodeURIComponent(id)}`
    )

    return response.data
  },

  async updateUserStatus(
    id: string,
    isActive: boolean
  ): Promise<UserResponse> {
    const response = await apiClient.patch<UserResponse>(
      `/users/admin/${encodeURIComponent(id)}/status`,
      { isActive }
    )

    return response.data
  },
}

export default userService