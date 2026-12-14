import {
  MessageSquare,
  Clock3,
  CheckCircle2,
  XCircle,
  Trash2,
  Star,
  Activity,
} from 'lucide-react'

import type { ReviewStats } from '../../types/review'

interface Props {
  stats: ReviewStats | null
  isLoading: boolean
}

export default function ReviewStatsCards({
  stats,
  isLoading,
}: Props) {
  const cards = [
    {
      title: 'Total Reviews',
      value: stats?.totalReviews,
      icon: MessageSquare,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Active Reviews',
      value: stats?.activeReviews,
      icon: Activity,
      color: 'bg-cyan-50 text-cyan-600',
    },
    {
      title: 'Pending Reviews',
      value: stats?.pendingReviews,
      icon: Clock3,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      title: 'Approved Reviews',
      value: stats?.approvedReviews,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      title: 'Rejected Reviews',
      value: stats?.rejectedReviews,
      icon: XCircle,
      color: 'bg-red-50 text-red-600',
    },
    {
      title: 'Removed Reviews',
      value: stats?.removedReviews,
      icon: Trash2,
      color: 'bg-slate-100 text-slate-600',
    },
    {
      title: 'Average Approved Rating',
      value: stats
        ? `${stats.averageRating.toFixed(1)} / 5`
        : undefined,
      icon: Star,
      color: 'bg-amber-50 text-amber-600',
    },
  ]

  const totalRated = Object.values(
    stats?.ratingDistribution ?? {}
  ).reduce((sum, count) => sum + count, 0)

  return (
    <div className="space-y-5">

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

              <p className="text-sm text-slate-500">
                {card.title}
              </p>

              {isLoading ? (
                <div className="mt-3 h-8 w-24 animate-pulse rounded bg-slate-200" />
              ) : (
                <h3 className="mt-2 text-2xl font-bold text-slate-900">
                  {card.value ?? '—'}
                </h3>
              )}
            </div>
          )
        })}

      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="text-lg font-bold">
          Rating Distribution
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Approved and verified purchase reviews
        </p>

        <div className="mt-5 space-y-4">

          {[5, 4, 3, 2, 1].map((star) => {
            const count =
              stats?.ratingDistribution[star] ?? 0

            const percentage =
              totalRated > 0
                ? count / totalRated * 100
                : 0

            return (
              <div key={star} className="flex items-center gap-4">

                <span className="flex w-12 items-center gap-1 text-sm font-medium">
                  {star}
                  <Star
                    size={15}
                    className="fill-amber-400 text-amber-400"
                  />
                </span>

                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">

                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{ width: `${percentage}%` }}
                  />

                </div>

                <span className="w-20 text-right text-sm text-slate-500">
                  {isLoading || !stats
                    ? '—'
                    : `${count} (${percentage.toFixed(0)}%)`}
                </span>

              </div>
            )
          })}

        </div>
      </div>

    </div>
  )
}
