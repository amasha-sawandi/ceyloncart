import type { ReviewStatus } from '../../types/review'

export default function ReviewStatusBadge({
  status,
}: {
  status: ReviewStatus
}) {
  const colors = {
    pending: 'bg-amber-50 text-amber-700',
    approved: 'bg-emerald-50 text-emerald-700',
    rejected: 'bg-red-50 text-red-700',
  }

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${colors[status]}`}
    >
      {status}
    </span>
  )
}
