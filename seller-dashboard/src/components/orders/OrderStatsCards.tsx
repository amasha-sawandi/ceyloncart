import {
  ShoppingBag,
  Clock,
  CheckCircle,
  Package,
  Truck,
  PackageCheck,
  XCircle,
  Wallet,
} from 'lucide-react'

import type { OrderStatistics } from '../../types/order'

import { formatCurrency } from '../../utils/orderUtils'

interface OrderStatsCardsProps {
  stats: OrderStatistics | null
  loading?: boolean
}

export default function OrderStatsCards({
  stats,
  loading = false,
}: OrderStatsCardsProps) {
  const cards = [
    {
      title: 'Total Orders',
      value: stats?.totalOrders,
      icon: ShoppingBag,
      style: 'bg-slate-100 text-slate-700',
    },
    {
      title: 'Pending',
      value: stats?.pending,
      icon: Clock,
      style: 'bg-amber-100 text-amber-600',
    },
    {
      title: 'Confirmed',
      value: stats?.confirmed,
      icon: CheckCircle,
      style: 'bg-blue-100 text-blue-600',
    },
    {
      title: 'Processing',
      value: stats?.processing,
      icon: Package,
      style: 'bg-purple-100 text-purple-600',
    },
    {
      title: 'Shipped',
      value: stats?.shipped,
      icon: Truck,
      style: 'bg-cyan-100 text-cyan-600',
    },
    {
      title: 'Delivered',
      value: stats?.delivered,
      icon: PackageCheck,
      style: 'bg-emerald-100 text-emerald-600',
    },
    {
      title: 'Cancelled',
      value: stats?.cancelled,
      icon: XCircle,
      style: 'bg-red-100 text-red-600',
    },
    {
      title: 'Delivered Order Value',
      value: stats
        ? formatCurrency(stats.deliveredOrderValue)
        : undefined,
      icon: Wallet,
      style: 'bg-green-100 text-green-600',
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
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${card.style}`}
            >
              <Icon size={23} />
            </div>

            <p className="text-sm font-medium text-slate-500">
              {card.title}
            </p>

            {loading ? (
              <div className="mt-2 h-7 w-24 animate-pulse rounded bg-slate-200" />
            ) : (
              <p className="mt-2 break-words text-2xl font-bold text-slate-900">
                {card.value ?? '—'}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}