import {
  Eye,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'

import type { MarketplaceUser } from '../../types/user'
import UserStatusBadge from './UserStatusBadge'

interface UserTableProps {
  users: MarketplaceUser[]
  isLoading: boolean
  updatingId: string | null
  onView: (user: MarketplaceUser) => void
  onToggleStatus: (user: MarketplaceUser) => void
}

const roleColors = {
  customer: 'bg-blue-50 text-blue-700',
  seller: 'bg-violet-50 text-violet-700',
  admin: 'bg-amber-50 text-amber-700',
}

export default function UserTable({
  users,
  isLoading,
  updatingId,
  onView,
  onToggleStatus,
}: UserTableProps) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
        Loading users...
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <Users className="mx-auto mb-4 text-slate-400" size={40} />
        <h3 className="font-semibold text-slate-900">
          No users found
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          Try changing your search or filters.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th className="px-5 py-4">User</th>
            <th className="px-5 py-4">Role</th>
            <th className="px-5 py-4">Phone</th>
            <th className="px-5 py-4">Status</th>
            <th className="px-5 py-4">Verification</th>
            <th className="px-5 py-4">Joined</th>
            <th className="px-5 py-4">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {users.map((user) => (
            <tr key={user._id} className="hover:bg-slate-50">
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 font-bold text-slate-700">
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      user.name.charAt(0).toUpperCase()
                    )}
                  </div>

                  <div>
                    <p className="font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>
              </td>

              <td className="px-5 py-4">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${roleColors[user.role]}`}
                >
                  {user.role}
                </span>
              </td>

              <td className="px-5 py-4 text-slate-600">
                {user.phone || '—'}
              </td>

              <td className="px-5 py-4">
                <UserStatusBadge isActive={user.isActive} />
              </td>

              <td className="px-5 py-4">
                {user.isVerified ? (
                  <span className="flex items-center gap-1 text-emerald-600">
                    <ShieldCheck size={16} />
                    Verified
                  </span>
                ) : (
                  <span className="text-slate-400">
                    Unverified
                  </span>
                )}
              </td>

              <td className="px-5 py-4 text-slate-600">
                {new Date(user.createdAt).toLocaleDateString(
                  'en-GB',
                  { timeZone: 'Asia/Colombo' }
                )}
              </td>

              <td className="px-5 py-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    title="View user"
                    aria-label={`View ${user.name}`}
                    onClick={() => onView(user)}
                    className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                  >
                    <Eye size={18} />
                  </button>

                  {user.role !== 'admin' && (
                    <button
                      type="button"
                      disabled={updatingId !== null}
                      title={
                        user.isActive
                          ? 'Deactivate user'
                          : 'Activate user'
                      }
                      aria-label={`${user.isActive ? 'Deactivate' : 'Activate'} ${user.name}`}
                      onClick={() => onToggleStatus(user)}
                      className={`rounded-lg p-2 disabled:opacity-50 ${
                        user.isActive
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                      }`}
                    >
                      {user.isActive ? (
                        <UserX size={18} />
                      ) : (
                        <UserCheck size={18} />
                      )}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
