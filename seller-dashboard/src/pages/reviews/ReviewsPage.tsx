import { useEffect, useState } from 'react'
import {
  Star,
  MessageSquare,
  CheckCircle,
  Clock,
  XCircle,
  ShieldCheck,
  RefreshCw,
  Search,
  Package,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  AlertCircle,
  RotateCcw,
} from 'lucide-react'

import axios from 'axios'
import reviewService from '../../services/reviewService'
import { useAuthStore } from '../../store/authStore'

import type {
  SellerReview,
  ReviewStats,
  ReviewPagination,
  ReviewStatus,
} from '../../types/review'

const statusStyles: Record<ReviewStatus, string> = {
  approved: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  rejected: 'bg-red-50 text-red-700',
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Colombo',
  })

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={16}
          className={
            star <= rating
              ? 'fill-amber-400 text-amber-400'
              : 'text-slate-300'
          }
        />
      ))}
      <span className="ml-1 text-sm font-medium">
        {rating}/5
      </span>
    </div>
  )
}

function StatusBadge({
  status,
}: {
  status: ReviewStatus
}) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        statusStyles[status] ??
        'bg-slate-100 text-slate-600'
      }`}
    >
      {status}
    </span>
  )
}

function ReviewsContent() {
  const token = useAuthStore((state) => state.token)

  const [reviews, setReviews] =
    useState<SellerReview[]>([])

  const [stats, setStats] =
    useState<ReviewStats | null>(null)

  const [pagination, setPagination] =
    useState<ReviewPagination | null>(null)

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  const [status, setStatus] =
    useState<ReviewStatus | 'all'>('all')

  const [rating, setRating] =
    useState<number | 'all'>('all')

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const [selectedReview, setSelectedReview] =
    useState<SellerReview | null>(null)

  const [detailLoading, setDetailLoading] =
    useState(false)

  const [detailError, setDetailError] =
    useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 400)

    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let active = true

    const loadReviews = async () => {
      setLoading(true)
      setError('')

      try {
        const [reviewResponse, statsResponse] =
          await Promise.all([
            reviewService.getSellerReviews({
              search,
              status,
              rating,
              page,
              limit,
            }),
            reviewService.getSellerReviewStats(),
          ])

        if (
          !active ||
          useAuthStore.getState().token !== token
        ) {
          return
        }

        if (
          !reviewResponse.success ||
          !statsResponse.success
        ) {
          throw new Error('Unable to load reviews')
        }

        if (
          page >
          reviewResponse.pagination.totalPages
        ) {
          setPage(
            reviewResponse.pagination.totalPages
          )
          return
        }

        setReviews(reviewResponse.reviews)
        setPagination(reviewResponse.pagination)
        setStats(statsResponse.stats)
      } catch (err) {
        if (
          !active ||
          useAuthStore.getState().token !== token
        ) {
          return
        }

        setReviews([])
        setStats(null)
        setPagination(null)

        setError(
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
                'Unable to load customer reviews'
            : 'Unable to load customer reviews'
        )
      } finally {
        if (
          active &&
          useAuthStore.getState().token === token
        ) {
          setLoading(false)
        }
      }
    }

    void loadReviews()

    return () => {
      active = false
    }
  }, [
    token,
    search,
    status,
    rating,
    page,
    limit,
    refreshKey,
  ])

  useEffect(() => {
    if (!selectedId) return

    let active = true

    const loadDetails = async () => {
      setDetailLoading(true)
      setDetailError('')
      setSelectedReview(null)

      try {
        const response =
          await reviewService.getSellerReviewById(
            selectedId
          )

        if (
          !active ||
          useAuthStore.getState().token !== token
        ) {
          return
        }

        if (!response.success) {
          throw new Error('Unable to load review')
        }

        setSelectedReview(response.review)
      } catch (err) {
        if (
          !active ||
          useAuthStore.getState().token !== token
        ) {
          return
        }

        setDetailError(
          axios.isAxiosError(err)
            ? err.response?.data?.message ||
                'Unable to load review'
            : 'Unable to load review'
        )
      } finally {
        if (
          active &&
          useAuthStore.getState().token === token
        ) {
          setDetailLoading(false)
        }
      }
    }

    void loadDetails()

    return () => {
      active = false
    }
  }, [selectedId, token])

  const resetFilters = () => {
    setSearchInput('')
    setSearch('')
    setStatus('all')
    setRating('all')
    setPage(1)
  }

  const cards = [
    {
      title: 'Total Reviews',
      value: stats?.totalReviews,
      icon: MessageSquare,
      color: 'bg-slate-100 text-slate-600',
    },
    {
      title: 'Average Rating',
      value: stats
        ? `${stats.averageRating.toFixed(1)} / 5`
        : undefined,
      icon: Star,
      color: 'bg-amber-100 text-amber-600',
    },
    {
      title: 'Approved Reviews',
      value: stats?.approvedReviews,
      icon: CheckCircle,
      color: 'bg-emerald-100 text-emerald-600',
    },
    {
      title: 'Pending Reviews',
      value: stats?.pendingReviews,
      icon: Clock,
      color: 'bg-amber-100 text-amber-600',
    },
    {
      title: 'Rejected Reviews',
      value: stats?.rejectedReviews,
      icon: XCircle,
      color: 'bg-red-100 text-red-600',
    },
    {
      title: 'Verified Reviews',
      value: stats?.verifiedReviews,
      icon: ShieldCheck,
      color: 'bg-blue-100 text-blue-600',
    },
  ]

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Customer Reviews
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor customer ratings and product feedback.
          </p>
        </div>

        <button
          onClick={() =>
            setRefreshKey((value) => value + 1)
          }
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-medium disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle size={20} />
            {error}
          </div>

          <button
            onClick={() =>
              setRefreshKey((value) => value + 1)
            }
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
          >
            Try Again
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  {card.title}
                </p>

                <div
                  className={`rounded-xl p-3 ${card.color}`}
                >
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="mt-4 text-2xl font-bold text-slate-900">
                {card.value ?? '—'}
              </h2>
            </div>
          )
        })}
      </div>

      {/* RATING DISTRIBUTION */}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Rating Distribution
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Based on approved, verified purchase reviews.
        </p>

        <div className="mt-6 space-y-4">
          {[5, 4, 3, 2, 1].map((star) => {
            const count =
              stats?.ratingDistribution[star] ?? 0

            const percentage = stats?.ratedReviews
              ? (count / stats.ratedReviews) * 100
              : 0

            return (
              <div
                key={star}
                className="flex items-center gap-3"
              >
                <span className="w-4 text-sm font-medium">
                  {star}
                </span>

                <Star
                  size={16}
                  className="fill-amber-400 text-amber-400"
                />

                <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{
                      width: `${percentage}%`,
                    }}
                  />
                </div>

                <span className="w-10 text-right text-sm text-slate-600">
                  {count}
                </span>

                <span className="w-14 text-right text-xs text-slate-500">
                  {percentage.toFixed(0)}%
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* FILTERS */}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Review Management
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Search and filter your customer reviews.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">

          <div>
            <label className="mb-2 block text-sm font-medium">
              Search Reviews
            </label>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-3 text-slate-400"
              />

              <input
                value={searchInput}
                maxLength={100}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                placeholder="Product or review..."
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-slate-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Review Status
            </label>

            <select
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value as
                    | ReviewStatus
                    | 'all'
                )
                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">
                All Statuses
              </option>
              <option value="approved">
                Approved
              </option>
              <option value="pending">
                Pending
              </option>
              <option value="rejected">
                Rejected
              </option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Rating
            </label>

            <select
              value={rating}
              onChange={(event) => {
                setRating(
                  event.target.value === 'all'
                    ? 'all'
                    : Number(event.target.value)
                )
                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">
                All Ratings
              </option>

              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} Star{value !== 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={resetFilters}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            >
              <RotateCcw size={16} />
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* REVIEW TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {loading ? (
          <div className="flex flex-col items-center gap-3 p-16 text-slate-500">
            <LoaderCircle
              size={30}
              className="animate-spin"
            />
            Loading customer reviews...
          </div>
        ) : error ? (
          <div className="p-12 text-center text-slate-500">
            Reviews could not be loaded.
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex flex-col items-center p-16 text-center">
            <div className="rounded-full bg-slate-100 p-5">
              <MessageSquare
                size={32}
                className="text-slate-400"
              />
            </div>

            <h3 className="mt-4 font-semibold text-slate-900">
              No reviews found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Customer reviews will appear here when available.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {[
                    'Product',
                    'Customer',
                    'Rating',
                    'Review',
                    'Status',
                    'Date',
                    'Action',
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
                {reviews.map((review) => (
                  <tr
                    key={review._id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {review.product?.images?.[0] ? (
                          <img
                            src={review.product.images[0]}
                            alt={review.product.name}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100">
                            <Package
                              size={20}
                              className="text-slate-400"
                            />
                          </div>
                        )}

                        <span className="max-w-40 text-sm font-medium">
                          {review.product?.name ||
                            'Unavailable product'}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm">
                      {review.customer?.name ||
                        'Customer'}

                      {review.isVerifiedPurchase && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
                          <ShieldCheck size={13} />
                          Verified Purchase
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <RatingStars
                        rating={review.rating}
                      />
                    </td>

                    <td className="px-5 py-4">
                      <p className="max-w-56 truncate text-sm font-semibold">
                        {review.title || 'Customer review'}
                      </p>

                      <p className="mt-1 max-w-56 truncate text-xs text-slate-500">
                        {review.comment}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge
                        status={review.status}
                      />
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                      {formatDate(review.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => {
                          setSelectedReview(null)
                          setDetailError('')
                          setDetailLoading(true)
                          setSelectedId(review._id)
                        }}
                        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-slate-100"
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}

        {!loading && !error && pagination && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 p-4">
            <p className="text-sm text-slate-500">
              Showing{' '}
              {pagination.totalReviews === 0
                ? 0
                : (page - 1) * limit + 1}
              {' '}to{' '}
              {Math.min(
                page * limit,
                pagination.totalReviews
              )}
              {' '}of {pagination.totalReviews} reviews
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-slate-500">
                Rows per page:
              </span>

              <select
                value={limit}
                onChange={(event) => {
                  setLimit(Number(event.target.value))
                  setPage(1)
                }}
                className="rounded-lg border px-3 py-2 text-sm"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>

              <button
                disabled={!pagination.hasPreviousPage}
                onClick={() =>
                  setPage((value) => Math.max(1, value - 1))
                }
                className="rounded-lg border p-2 disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="text-sm">
                Page {page} of {pagination.totalPages}
              </span>

              <button
                disabled={!pagination.hasNextPage}
                onClick={() =>
                  setPage((value) => value + 1)
                }
                className="rounded-lg border p-2 disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* INFORMATION */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
        <ShieldCheck
          size={20}
          className="shrink-0"
        />

        <p>
          Customer reviews are read-only.
          Review approval, rejection and removal
          are managed by platform administrators.
        </p>
      </div>

      {/* REVIEW DETAILS MODAL */}

      {selectedId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">

            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-xl font-bold">
                Review Details
              </h2>

              <button
                aria-label="Close review details"
                onClick={() => {
                  setSelectedId(null)
                  setSelectedReview(null)
                }}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <div className="space-y-5 p-6">

              {detailLoading && (
                <div className="flex justify-center p-10">
                  <LoaderCircle
                    className="animate-spin text-slate-500"
                    size={30}
                  />
                </div>
              )}

              {detailError && (
                <div className="rounded-xl bg-red-50 p-4 text-red-700">
                  {detailError}
                </div>
              )}

              {selectedReview && !detailLoading && (
                <>
                  <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-4">
                    {selectedReview.product?.images?.[0] ? (
                      <img
                        src={
                          selectedReview.product.images[0]
                        }
                        alt={
                          selectedReview.product.name
                        }
                        className="h-20 w-20 rounded-xl object-cover"
                      />
                    ) : (
                      <Package
                        size={40}
                        className="text-slate-400"
                      />
                    )}

                    <div>
                      <p className="font-semibold">
                        {selectedReview.product?.name ||
                          'Unavailable product'}
                      </p>

                      <div className="mt-2">
                        <RatingStars
                          rating={selectedReview.rating}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">
                        {selectedReview.customer?.name ||
                          'Customer'}
                      </p>

                      <p className="text-sm text-slate-500">
                        {formatDate(
                          selectedReview.createdAt
                        )}
                      </p>
                    </div>

                    <StatusBadge
                      status={selectedReview.status}
                    />
                  </div>

                  {selectedReview.isVerifiedPurchase && (
                    <div className="flex items-center gap-2 text-sm text-emerald-600">
                      <ShieldCheck size={18} />
                      Verified Purchase
                    </div>
                  )}

                  <div className="rounded-xl border p-5">
                    <h3 className="font-semibold">
                      {selectedReview.title ||
                        'Customer Review'}
                    </h3>

                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                      {selectedReview.comment}
                    </p>
                  </div>

                  {selectedReview.isEdited && (
                    <p className="text-xs text-slate-500">
                      Edited by customer
                      {selectedReview.editedAt
                        ? ` on ${formatDate(
                            selectedReview.editedAt
                          )}`
                        : ''}
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="flex justify-end border-t p-5">
              <button
                onClick={() => {
                  setSelectedId(null)
                  setSelectedReview(null)
                }}
                className="rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-medium text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function ReviewsPage() {
  const token = useAuthStore((state) => state.token)

  if (!token) return null

  return <ReviewsContent key={token} />
}