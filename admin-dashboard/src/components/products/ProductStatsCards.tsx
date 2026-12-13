import {
  Package,
  CheckCircle2,
  Clock3,
  XCircle,
} from 'lucide-react'

import type { ProductStats } from '../../types/product'

interface Props {
  stats: ProductStats | null
  isLoading: boolean
}

export default function ProductStatsCards({
  stats,
  isLoading,
}: Props) {
  const cards = [
    {
      title: 'Total Products',
      value: stats?.total,
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Approved Products',
      value: stats?.approved,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Pending Approval',
      value: stats?.pending,
      icon: Clock3,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Rejected Products',
      value: stats?.rejected,
      icon: XCircle,
      color: 'bg-red-50 text-red-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon

        return (
          <div
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${card.color}`}>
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
