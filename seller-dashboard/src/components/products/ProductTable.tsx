import {
  Package,
  Pencil,
  Trash2,
  Star,
} from 'lucide-react'

import type { Product } from '../../types/product'
import ProductStatusBadge from './ProductStatusBadge'

interface Props {
  products: Product[]
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
  deletingId: string | null
}

const formatPrice = (price: number) =>
  `Rs. ${price.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

export default function ProductTable({
  products,
  onEdit,
  onDelete,
  deletingId,
}: Props) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Package
          size={48}
          className="text-slate-300"
        />

        <h3 className="mt-4 font-semibold text-slate-800">
          No products found
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Add a product or change your filters.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[950px] text-left text-sm">
        <thead className="bg-slate-50 text-slate-500">
          <tr>
            {[
              'Product',
              'Price',
              'Stock',
              'Rating',
              'Status',
              'Actions',
            ].map((heading) => (
              <th
                key={heading}
                className="px-5 py-4 font-semibold"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {products.map((product) => {
            const category =
              typeof product.category === 'object'
                ? product.category?.name
                : product.category

            const hasDiscount =
              product.discountPrice !== null &&
              product.discountPrice > 0 &&
              product.discountPrice < product.price

            return (
              <tr
                key={product._id}
                className="hover:bg-slate-50"
              >
                <td className="px-5 py-5">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display =
                              'none'
                          }}
                        />
                      ) : (
                        <Package
                          size={26}
                          className="text-slate-400"
                        />
                      )}
                    </div>

                    <div>
                      <p className="font-semibold text-slate-900">
                        {product.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {category || 'Uncategorized'}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        SKU: {product.sku}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="whitespace-nowrap px-5 py-5">
                  <p className="font-semibold text-slate-900">
                    {formatPrice(
                      hasDiscount
                        ? product.discountPrice!
                        : product.price,
                    )}
                  </p>

                  {hasDiscount && (
                    <p className="mt-1 text-xs text-slate-400 line-through">
                      {formatPrice(product.price)}
                    </p>
                  )}
                </td>

                <td className="px-5 py-5">
                  <p
                    className={`font-semibold ${
                      product.stock === 0
                        ? 'text-red-600'
                        : product.stock <= 5
                          ? 'text-amber-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {product.stock} units
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {product.stock === 0
                      ? 'Out of stock'
                      : product.stock <= 5
                        ? 'Low stock'
                        : 'In stock'}
                  </p>
                </td>

                <td className="px-5 py-5">
                  <div className="flex items-center gap-1">
                    <Star
                      size={15}
                      className="fill-amber-400 text-amber-400"
                    />

                    <span className="font-medium">
                      {product.rating || 0}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    {product.numReviews || 0} reviews
                  </p>
                </td>

                <td className="px-5 py-5">
                  <ProductStatusBadge
                    status={product.status}
                  />

                  {!product.isActive && (
                    <p className="mt-1 text-xs text-red-500">
                      Inactive
                    </p>
                  )}
                </td>

                <td className="px-5 py-5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      title="Edit product"
                      aria-label={`Edit ${product.name}`}
                      disabled={deletingId !== null}
                      onClick={() => onEdit(product)}
                      className="rounded-lg bg-slate-100 p-2.5 text-slate-600 hover:bg-slate-200 disabled:opacity-50"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      title="Delete product"
                      aria-label={`Delete ${product.name}`}
                      disabled={
                        deletingId !== null ||
                        !product.isActive
                      }
                      onClick={() => onDelete(product)}
                      className="rounded-lg bg-red-50 p-2.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}