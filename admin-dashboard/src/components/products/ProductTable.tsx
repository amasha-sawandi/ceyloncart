import {
  Package,
  Eye,
  Check,
  X,
  LoaderCircle,
} from 'lucide-react'

import type { Product } from '../../types/product'
import ProductStatusBadge from './ProductStatusBadge'

interface Props {
  products: Product[]
  isLoading: boolean
  updatingId: string | null
  onView: (product: Product) => void
  onStatusChange: (
    product: Product,
    status: 'approved' | 'rejected'
  ) => void
}

function formatPrice(value: number) {
  return `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export default function ProductTable({
  products,
  isLoading,
  updatingId,
  onView,
  onStatusChange,
}: Props) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <LoaderCircle className="mx-auto mb-3 animate-spin text-slate-500" />
        <p className="text-sm text-slate-500">
          Loading products...
        </p>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <Package size={40} className="mx-auto mb-4 text-slate-400" />
        <h3 className="font-semibold text-slate-900">
          No products found
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          Try changing your search or filters.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            {[
              'Product',
              'Seller',
              'Category',
              'Price',
              'Stock',
              'Status',
              'Actions',
            ].map((heading) => (
              <th key={heading} className="px-5 py-4">
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {products.map((product) => (
            <tr key={product._id} className="hover:bg-slate-50">

              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="text-slate-400" />
                    )}
                  </div>

                  <div>
                    <p className="max-w-52 truncate font-semibold text-slate-900">
                      {product.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {product.sku}
                    </p>
                  </div>
                </div>
              </td>

              <td className="px-5 py-4">
                <p className="font-medium text-slate-700">
                  {product.seller?.name || 'Unavailable'}
                </p>
                <p className="text-xs text-slate-500">
                  {product.seller?.email || '—'}
                </p>
              </td>

              <td className="px-5 py-4 text-slate-600">
                {product.category?.name || 'Unavailable'}
              </td>

              <td className="px-5 py-4">
                <p className="font-semibold text-slate-900">
                  {formatPrice(product.discountPrice ?? product.price)}
                </p>

                {product.discountPrice !== null &&
                  product.discountPrice < product.price && (
                    <p className="text-xs text-slate-400 line-through">
                      {formatPrice(product.price)}
                    </p>
                  )}
              </td>

              <td className="px-5 py-4">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  product.stock === 0
                    ? 'bg-red-50 text-red-700'
                    : product.stock <= 5
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-emerald-50 text-emerald-700'
                }`}>
                  {product.stock === 0
                    ? 'Out of stock'
                    : `${product.stock} in stock`}
                </span>
              </td>

              <td className="px-5 py-4">
                <ProductStatusBadge status={product.status} />
              </td>

              <td className="px-5 py-4">
                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    title="View product"
                    aria-label={`View ${product.name}`}
                    onClick={() => onView(product)}
                    className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                  >
                    <Eye size={18} />
                  </button>

                  {product.status !== 'approved' && (
                    <button
                      type="button"
                      title="Approve product"
                      aria-label={`Approve ${product.name}`}
                      disabled={updatingId !== null}
                      onClick={() => onStatusChange(product, 'approved')}
                      className="rounded-lg bg-emerald-50 p-2 text-emerald-600 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      <Check size={18} />
                    </button>
                  )}

                  {product.status !== 'rejected' && (
                    <button
                      type="button"
                      title="Reject product"
                      aria-label={`Reject ${product.name}`}
                      disabled={updatingId !== null}
                      onClick={() => onStatusChange(product, 'rejected')}
                      className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >
                      <X size={18} />
                    </button>
                  )}

                  {updatingId === product._id && (
                    <LoaderCircle size={18} className="animate-spin text-slate-500" />
                  )}

                </div>
              </td>

            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
