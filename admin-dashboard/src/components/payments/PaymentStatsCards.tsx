import {
  CreditCard,
  Wallet,
  Clock3,
  Undo2,
  TrendingUp,
  CircleX,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react'

import type { PaymentStats } from '../../types/payment'
import { formatCurrency } from '../../utils/paymentUtils'

interface Props {
  stats: PaymentStats | null
  isLoading: boolean
}

export default function PaymentStatsCards({
  stats,
  isLoading,
}: Props) {
  const cards = [
    {
      title: 'Total Payments',
      value: stats?.totalPayments,
      icon: CreditCard,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Gross Collected',
      value: stats && formatCurrency(stats.grossCollected),
      icon: Wallet,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Pending Amount',
      value: stats && formatCurrency(stats.pendingAmount),
      icon: Clock3,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Total Refunded',
      value: stats && formatCurrency(stats.totalRefunded),
      icon: Undo2,
      color: 'bg-violet-50 text-violet-600',
    },
    {
      title: 'Net Collected',
      value: stats && formatCurrency(stats.netCollected),
      icon: TrendingUp,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Failed Amount',
      value: stats && formatCurrency(stats.failedAmount),
      icon: CircleX,
      color: 'bg-red-50 text-red-600',
    },
    {
      title: 'Chargeback Amount',
      value: stats && formatCurrency(stats.chargebackAmount),
      icon: ShieldAlert,
      color: 'bg-red-50 text-red-600',
    },
    {
      title: 'Paid Payments',
      value: stats?.paymentStatuses.paid,
      icon: CheckCircle2,
      color: 'bg-cyan-50 text-cyan-600',
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              <div className="mt-3 h-8 w-28 animate-pulse rounded bg-slate-200" />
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
