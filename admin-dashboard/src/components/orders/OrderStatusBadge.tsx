interface Props {
  status: string
}

export default function OrderStatusBadge({ status }: Props) {
  const color =
    ['delivered', 'completed', 'paid'].includes(status)
      ? 'bg-emerald-50 text-emerald-700'
      : ['cancelled', 'failed'].includes(status)
        ? 'bg-red-50 text-red-700'
        : ['pending', 'partially_cancelled'].includes(status)
          ? 'bg-amber-50 text-amber-700'
          : ['refunded', 'partially_refunded'].includes(status)
            ? 'bg-violet-50 text-violet-700'
            : 'bg-blue-50 text-blue-700'

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${color}`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  )
}
