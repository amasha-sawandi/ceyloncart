import {
  Eye,
  MessageSquare,
  LoaderCircle,
  ShieldCheck,
  Package,
} from 'lucide-react'

import type { Review } from '../../types/review'

import StarRating from './StarRating'
import ReviewStatusBadge from './ReviewStatusBadge'

interface Props {
  reviews: Review[]
  isLoading: boolean
  onView: (review: Review) => void
}

export default function ReviewTable({
  reviews,
  isLoading,
  onView,
}: Props) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <LoaderCircle className="mx-auto mb-3 animate-spin text-slate-500" />
        <p className="text-sm text-slate-500">
          Loading reviews...
        </p>
      </div>
    )
  }

  if (!reviews.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <MessageSquare
          size={40}
          className="mx-auto mb-4 text-slate-400"
        />

        <h3 className="font-semibold">
          No reviews found
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Try changing your filters.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">

      <table className="w-full text-left text-sm">

        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">

          <tr>
            {[
              'Product',
              'Customer',
              'Rating',
              'Review',
              'Status',
              'Date',
              'Actions',
            ].map((heading) => (
              <th
                key={heading}
                className="whitespace-nowrap px-5 py-4"
              >
                {heading}
              </th>
            ))}
          </tr>

        </thead>

        <tbody className="divide-y divide-slate-100">

          {reviews.map((review) => (
            <tr
              key={review._id}
              className="hover:bg-slate-50"
            >

              <td className="min-w-52 px-5 py-4">

                <div className="flex items-center gap-3">

                  {review.product?.images?.[0] ? (
                    <img
                      src={review.product.images[0]}
                      alt={review.product.name}
                      className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">
                      <Package
                        size={22}
                        className="text-slate-400"
                      />
                    </div>
                  )}

                  <div>
                    <p className="font-semibold">
                      {review.product?.name || 'Unavailable'}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {review.seller?.name || 'Unknown seller'}
                    </p>
                  </div>

                </div>

              </td>

              <td className="px-5 py-4">

                <p className="font-medium">
                  {review.customer?.name || 'Unavailable'}
                </p>

                <p className="text-xs text-slate-500">
                  {review.customer?.email || '—'}
                </p>

                {review.isVerifiedPurchase && (
                  <span className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600">
                    <ShieldCheck size={14} />
                    Verified Purchase
                  </span>
                )}

              </td>

              <td className="px-5 py-4">
                <StarRating rating={review.rating} />
              </td>

              <td className="min-w-52 max-w-xs px-5 py-4">

                <p className="line-clamp-1 font-semibold">
                  {review.title || 'Customer Review'}
                </p>

                <p className="mt-1 line-clamp-2 break-words text-slate-500">
                  {review.comment}
                </p>

                {review.isEdited && (
                  <span className="text-xs text-slate-400">
                    Edited
                  </span>
                )}

              </td>

              <td className="px-5 py-4">
                <ReviewStatusBadge status={review.status} />
              </td>

              <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                {new Date(review.createdAt).toLocaleDateString(
                  'en-GB',
                  { timeZone: 'Asia/Colombo' }
                )}
              </td>

              <td className="px-5 py-4">

                <button
                  onClick={() => onView(review)}
                  title="View and moderate review"
                  aria-label="View and moderate review"
                  className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                >
                  <Eye size={18} />
                </button>

              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  )
}
