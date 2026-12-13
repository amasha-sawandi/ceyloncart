import {
  Users,
  UserRound,
  Store,
  ShieldCheck,
  UserCheck,
  UserX,
  BadgeCheck,
} from 'lucide-react'

import type { UserStats } from '../../types/user'

interface UserStatsCardsProps {
  stats: UserStats | null
  isLoading?: boolean
}

export default function UserStatsCards({
  stats,
  isLoading = false,
}: UserStatsCardsProps) {
  const cards = [
    {
      title: 'Total Users',
      value: stats?.totalUsers,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Customers',
      value: stats?.totalCustomers,
      icon: UserRound,
      color: 'bg-violet-50 text-violet-600',
    },
    {
      title: 'Sellers',
      value: stats?.totalSellers,
      icon: Store,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Administrators',
      value: stats?.totalAdmins,
      icon: ShieldCheck,
      color: 'bg-slate-100 text-slate-700',
    },
    {
      title: 'Active Users',
      value: stats?.activeUsers,
      icon: UserCheck,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Inactive Users',
      value: stats?.inactiveUsers,
      icon: UserX,
      color: 'bg-red-50 text-red-600',
    },
    {
      title: 'Verified Users',
      value: stats?.verifiedUsers,
      icon: BadgeCheck,
      color: 'bg-cyan-50 text-cyan-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon

        return (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}
            >
              <Icon size={24} />
            </div>

            <p className="text-sm font-medium text-slate-500">
              {card.title}
            </p>

            {isLoading ? (
              <div className="mt-3 h-8 w-20 animate-pulse rounded bg-slate-200" />
            ) : (
              <h3 className="mt-2 text-3xl font-bold text-slate-900">
                {card.value?.toLocaleString() ?? '—'}
              </h3>
            )}
          </div>
        )
      })}
    </div>
  )
}
