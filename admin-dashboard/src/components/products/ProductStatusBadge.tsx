import type { ProductStatus } from '../../types/product'

interface Props {
  status: ProductStatus
}

const colors: Record<ProductStatus, string> = {
  approved: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  rejected: 'bg-red-50 text-red-700',
}

const dots: Record<ProductStatus, string> = {
  approved: 'bg-emerald-500',
  pending: 'bg-amber-500',
  rejected: 'bg-red-500',
}

export default function ProductStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ${colors[status]}`}
    >
      <span className={`h-2 w-2 rounded-full ${dots[status]}`} />
      {status}
    </span>
  )
}
