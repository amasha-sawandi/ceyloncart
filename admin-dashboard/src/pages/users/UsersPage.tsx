import { useEffect, useState, useRef } from 'react'
import axios from 'axios'

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'

import UserStatsCards from '../../components/users/UserStatsCards'
import UserTable from '../../components/users/UserTable'
import UserStatusBadge from '../../components/users/UserStatusBadge'

import userService from '../../services/userService'
import { useAuthStore } from '../../store/authStore'

import type {
  MarketplaceUser,
  UserStats,
  UserPagination,
  UserRole,
  UserStatus,
} from '../../types/user'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      'Unable to connect to the server.'
    )
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

function UsersContent({ token }: { token: string | null }) {
  const [users, setUsers] = useState<MarketplaceUser[]>([])
  const [stats, setStats] = useState<UserStats | null>(null)
  const [pagination, setPagination] =
    useState<UserPagination | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<UserRole | 'all'>('all')
  const [status, setStatus] = useState<UserStatus | 'all'>('all')

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedUser, setSelectedUser] =
    useState<MarketplaceUser | null>(null)

  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  const [updatingId, setUpdatingId] =
    useState<string | null>(null)

  const mutationLock = useRef(false)
  const detailVersion = useRef(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let active = true

    async function loadUsers() {
      setIsLoading(true)
      setError('')

      try {
        const [userResponse, statsResponse] =
          await Promise.all([
            userService.getUsers({
              search,
              role,
              status,
              page,
              limit,
            }),
            userService.getUserStats(),
          ])

        if (!active) return

        if (!userResponse.success || !statsResponse.success) {
          throw new Error('Unable to load user information.')
        }

        if (
          page > 1 &&
          page > Math.max(1, userResponse.pagination.totalPages)
        ) {
          setPage(Math.max(1, userResponse.pagination.totalPages))
          return
        }

        setUsers(userResponse.users)
        setPagination(userResponse.pagination)
        setStats(statsResponse.stats)
      } catch (error) {
        if (!active) return

        setUsers([])
        setPagination(null)
        setStats(null)
        setError(getErrorMessage(error))
      } finally {
        if (active) setIsLoading(false)
      }
    }

    if (token) void loadUsers()

    return () => {
      active = false
    }
  }, [token, search, role, status, page, limit, refreshKey])

  function resetFilters() {
    setSearchInput('')
    setSearch('')
    setRole('all')
    setStatus('all')
    setPage(1)
    setLimit(10)
  }

  function refresh() {
    setRefreshKey((previous) => previous + 1)
  }

  function closeDetails() {
    detailVersion.current++
    setSelectedUser(null)
    setDetailLoading(false)
    setDetailError('')
  }

  async function handleView(user: MarketplaceUser) {
    const version = ++detailVersion.current

    setSelectedUser(user)
    setDetailLoading(true)
    setDetailError('')

    try {
      const response = await userService.getUserById(user._id)

      if (
        version !== detailVersion.current ||
        useAuthStore.getState().token !== token
      ) return

      if (!response.success) {
        throw new Error(response.message || 'Unable to load user.')
      }

      setSelectedUser(response.user)
    } catch (error) {
      if (
        version === detailVersion.current &&
        useAuthStore.getState().token === token
      ) {
        setDetailError(getErrorMessage(error))
      }
    } finally {
      if (
        version === detailVersion.current &&
        useAuthStore.getState().token === token
      ) {
        setDetailLoading(false)
      }
    }
  }

  async function handleToggleStatus(user: MarketplaceUser) {
    if (
      user.role === 'admin' ||
      mutationLock.current ||
      !token ||
      useAuthStore.getState().token !== token
    ) return

    const nextStatus = !user.isActive
    const action = nextStatus ? 'activate' : 'deactivate'

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}'s account?`
    )

    if (!confirmed) return

    mutationLock.current = true
    setUpdatingId(user._id)
    setError('')
    setSuccess('')

    try {
      const response = await userService.updateUserStatus(
        user._id,
        nextStatus
      )

      if (useAuthStore.getState().token !== token) return

      if (!response.success) {
        throw new Error(response.message || 'Update failed.')
      }

      setUsers((previous) =>
        previous.map((item) =>
          item._id === user._id ? response.user : item
        )
      )

      setSelectedUser((previous) =>
        previous?._id === user._id
          ? response.user
          : previous
      )

      setSuccess(
        response.message ||
        `Account ${nextStatus ? 'activated' : 'deactivated'} successfully.`
      )

      refresh()
    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getErrorMessage(error))
      }
    } finally {
      mutationLock.current = false

      if (useAuthStore.getState().token === token) {
        setUpdatingId(null)
      }
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            User Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage marketplace customers, sellers and administrators.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={isLoading || updatingId !== null}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={isLoading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      <UserStatsCards
        stats={stats}
        isLoading={isLoading}
      />

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={20} className="shrink-0" />
          <span className="flex-1">{success}</span>
          <button type="button" onClick={() => setSuccess('')} aria-label="Dismiss message">
            <X size={18} />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="mb-4 font-semibold text-slate-900">
          Search & Filter Users
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-3.5 text-slate-400"
            />

            <input
              type="search"
              aria-label="Search users"
              value={searchInput}
              maxLength={100}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Name, email or phone..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-slate-500"
            />
          </div>

          <select
            aria-label="Filter by role"
            value={role}
            onChange={(event) => {
              setRole(event.target.value as UserRole | 'all')
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Roles</option>
            <option value="customer">Customers</option>
            <option value="seller">Sellers</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as UserStatus | 'all')
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset Filters
          </button>

        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">
          All Users
        </h2>

        <span className="text-sm text-slate-500">
          {pagination?.totalUsers ?? 0} users found
        </span>
      </div>

      <UserTable
        users={users}
        isLoading={isLoading}
        updatingId={updatingId}
        onView={handleView}
        onToggleStatus={handleToggleStatus}
      />

      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-500">
              Rows per page:
            </span>

            <select
              aria-label="Rows per page"
              value={limit}
              onChange={(event) => {
                setLimit(Number(event.target.value))
                setPage(1)
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-3">

            <button
              type="button"
              aria-label="Previous page"
              disabled={!pagination.hasPreviousPage || isLoading}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-sm text-slate-600">
              Page {pagination.currentPage} of {Math.max(1, pagination.totalPages)}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={!pagination.hasNextPage || isLoading}
              onClick={() => setPage((previous) => previous + 1)}
              className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>

          </div>
        </div>
      )}

      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={closeDetails}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="User details"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                User Details
              </h2>

              <button type="button" aria-label="Close details" onClick={closeDetails}>
                <X size={22} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex justify-center py-12">
                <LoaderCircle className="animate-spin text-slate-500" />
              </div>
            ) : detailError ? (
              <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {detailError}
              </p>
            ) : (
              <>
                <div className="mb-6 flex items-center gap-4">

                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-2xl font-bold text-slate-700">
                    {selectedUser.profileImage ? (
                      <img
                        src={selectedUser.profileImage}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      selectedUser.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900">
                      {selectedUser.name}
                    </h3>

                    <p className="break-all text-sm text-slate-500">
                      {selectedUser.email}
                    </p>
                  </div>
                </div>

                <div className="space-y-4 rounded-xl bg-slate-50 p-4 text-sm">

                  {[
                    ['User ID', selectedUser._id],
                    ['Full Name', selectedUser.name],
                    ['Email', selectedUser.email],
                    ['Phone', selectedUser.phone || 'Not provided'],
                    ['Role', selectedUser.role],
                    ['Verification', selectedUser.isVerified ? 'Verified' : 'Unverified'],
                    ['Joined', new Date(selectedUser.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })],
                    ['Last Updated', new Date(selectedUser.updatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4">
                      <span className="shrink-0 text-slate-500">
                        {label}
                      </span>

                      <span className="break-all text-right font-medium text-slate-900">
                        {value}
                      </span>
                    </div>
                  ))}

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      Account Status
                    </span>

                    <UserStatusBadge isActive={selectedUser.isActive} />
                  </div>

                </div>

                {selectedUser.role === 'admin' && (
                  <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
                    Administrator accounts are protected from status changes.
                  </p>
                )}
              </>
            )}

            <button
              type="button"
              onClick={closeDetails}
              className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white"
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  )
}

export default function UsersPage() {
  const token = useAuthStore((state) => state.token)

  return <UsersContent key={token ?? 'no-session'} token={token} />
}
