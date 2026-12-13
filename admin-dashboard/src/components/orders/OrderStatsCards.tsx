import {
  ShoppingBag,
  Clock3,
  Truck,
  CheckCircle2,
  XCircle,
  Wallet,
  TrendingUp,
  Package,
} from 'lucide-react'

import type { OrderStats } from '../../types/order'

export function formatCurrency(value: number) {
  return `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

interface Props {
  stats: OrderStats | null
  isLoading: boolean
}

export default function OrderStatsCards({
  stats,
  isLoading,
}: Props) {
  const cards = [
    {
      title: 'Total Orders',
      value: stats?.totalOrders,
      icon: ShoppingBag,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Pending Orders',
      value: stats?.orderStatuses.pending,
      icon: Clock3,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Shipped Seller Orders',
      value: stats?.sellerOrderStatuses.shipped,
      icon: Truck,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      title: 'Delivered Seller Orders',
      value: stats?.sellerOrderStatuses.delivered,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Cancelled Seller Orders',
      value: stats?.sellerOrderStatuses.cancelled,
      icon: XCircle,
      color: 'bg-red-50 text-red-600',
    },
    {
      title: 'Gross Order Value',
      value: stats ? formatCurrency(stats.grossOrderValue) : undefined,
      icon: Wallet,
      color: 'bg-violet-50 text-violet-600',
    },
    {
      title: 'Delivered Order Value',
      value: stats ? formatCurrency(stats.deliveredOrderValue) : undefined,
      icon: TrendingUp,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Non-cancelled Order Value',
      value: stats ? formatCurrency(stats.activeOrderValue) : undefined,
      icon: Package,
      color: 'bg-cyan-50 text-cyan-600',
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
              <div className="mt-3 h-8 w-24 animate-pulse rounded bg-slate-200" />
            ) : (
              <h3 className="mt-2 break-words text-xl font-bold text-slate-900">
                {card.value ?? '—'}
              </h3>
            )}
          </div>
        )
      })}
    </div>
  )
}
