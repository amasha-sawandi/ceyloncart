import {
  CreditCard,
  Wallet,
  Clock,
  Undo2,
  Banknote,
  CircleX,
  ShieldAlert,
} from 'lucide-react'

import type {
  SellerPaymentStats,
} from '../../types/payment'

import {
  formatPaymentCurrency,
} from '../../utils/paymentUtils'

interface PaymentStatsCardsProps {
  stats: SellerPaymentStats | null
  isLoading?: boolean
}

export default function PaymentStatsCards({
  stats,
  isLoading = false,
}: PaymentStatsCardsProps) {
  const cards = [
    {
      title: 'Total Payments',
      value: stats
        ? String(stats.totalPayments)
        : '—',
      icon: CreditCard,
      color: 'text-slate-700',
      background: 'bg-slate-100',
      description: 'All COD payment records',
    },
    {
      title: 'Gross Collected',
      value: stats
        ? formatPaymentCurrency(stats.grossCollected)
        : '—',
      icon: Wallet,
      color: 'text-emerald-600',
      background: 'bg-emerald-100',
      description: 'Verified collected payments',
    },
    {
      title: 'Pending Amount',
      value: stats
        ? formatPaymentCurrency(stats.pendingAmount)
        : '—',
      icon: Clock,
      color: 'text-amber-600',
      background: 'bg-amber-100',
      description: 'Awaiting payment confirmation',
    },
    {
      title: 'Total Refunded',
      value: stats
        ? formatPaymentCurrency(stats.totalRefunded)
        : '—',
      icon: Undo2,
      color: 'text-purple-600',
      background: 'bg-purple-100',
      description: 'Recorded refunded payments',
    },
    {
      title: 'Net Collected',
      value: stats
        ? formatPaymentCurrency(stats.netCollected)
        : '—',
      icon: Banknote,
      color: 'text-emerald-600',
      background: 'bg-emerald-100',
      description: 'Collected amount minus refunds',
    },
    {
      title: 'Failed Amount',
      value: stats
        ? formatPaymentCurrency(stats.failedAmount)
        : '—',
      icon: CircleX,
      color: 'text-red-600',
      background: 'bg-red-100',
      description: 'Unsuccessful payments',
    },
    {
      title: 'Chargeback Amount',
      value: stats
        ? formatPaymentCurrency(stats.chargebackAmount)
        : '—',
      icon: ShieldAlert,
      color: 'text-rose-600',
      background: 'bg-rose-100',
      description: 'Recorded chargeback payments',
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
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-slate-500">
                {card.title}
              </p>

              <div
                className={`rounded-xl p-3 ${card.background}`}
              >
                <Icon
                  size={21}
                  className={card.color}
                />
              </div>
            </div>

            {isLoading ? (
              <div className="h-8 w-32 animate-pulse rounded-lg bg-slate-200" />
            ) : (
              <h3 className="break-words text-2xl font-bold text-slate-900">
                {card.value}
              </h3>
            )}

            <p className="mt-2 text-xs text-slate-500">
              {card.description}
            </p>
          </div>
        )
      })}
    </div>
  )
}