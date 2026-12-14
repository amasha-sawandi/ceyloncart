import { useEffect, useState, useRef } from 'react'

import {
  RefreshCw,
  Filter,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'

import axios from 'axios'

import type {
  Review,
  ReviewStats,
  ReviewStatus,
  ReviewPagination,
} from '../../types/review'

import reviewService from '../../services/reviewService'

import ReviewStatsCards from '../../components/reviews/ReviewStatsCards'
import ReviewTable from '../../components/reviews/ReviewTable'
import ReviewDetailsModal from '../../components/reviews/ReviewDetailsModal'

import { useAuthStore } from '../../store/authStore'

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ||
      'Unable to connect to the server.'
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

function ReviewsContent() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [stats, setStats] = useState<ReviewStats | null>(null)

  const [pagination, setPagination] =
    useState<ReviewPagination | null>(null)

  const [status, setStatus] =
    useState<ReviewStatus | ''>('')

  const [rating, setRating] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedReview, setSelectedReview] =
    useState<Review | null>(null)

  const [detailsLoading, setDetailsLoading] = useState(false)
  const [modalError, setModalError] = useState('')
  const [busy, setBusy] = useState(false)

  const mutationLock = useRef(false)
  const detailsLock = useRef(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false
    }
  }, [])

  function refresh() {
    setRefreshKey((value) => value + 1)
  }

  useEffect(() => {
    let active = true

    async function loadReviews() {
      setLoading(true)
      setError('')

      try {
        const [listResponse, statsResponse] =
          await Promise.all([
            reviewService.getReviews({
              status: status || undefined,
              rating: rating ? Number(rating) : undefined,
              page,
              limit,
            }),

            reviewService.getReviewStats(),
          ])

        if (!listResponse.success || !statsResponse.success) {
          throw new Error(
            listResponse.message ||
            statsResponse.message ||
            'Unable to load reviews.'
          )
        }

        if (!active) return

        const lastPage = Math.max(
          1,
          listResponse.pagination.totalPages
        )

        if (page > lastPage) {
          setPage(lastPage)
          return
        }

        setReviews(listResponse.reviews)
        setPagination(listResponse.pagination)
        setStats(statsResponse.data)

      } catch (error) {
        if (active) {
          setError(getErrorMessage(error))
          setReviews([])
          setStats(null)
          setPagination(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadReviews()

    return () => {
      active = false
    }
  }, [status, rating, page, limit, refreshKey])

  async function viewReview(review: Review) {
    if (detailsLock.current || mutationLock.current) return

    const token = useAuthStore.getState().token

    detailsLock.current = true
    setDetailsLoading(true)
    setModalError('')
    setError('')
    setSuccess('')

    try {
      const response =
        await reviewService.getReviewById(review._id)

      if (!response.success || !response.review) {
        throw new Error(
          response.message || 'Review not found.'
        )
      }

      if (
        mounted.current &&
        useAuthStore.getState().token === token
      ) {
        setSelectedReview(response.review)
      }

    } catch (error) {
      if (
        mounted.current &&
        useAuthStore.getState().token === token
      ) {
        setError(getErrorMessage(error))
      }
    } finally {
      detailsLock.current = false

      if (mounted.current) {
        setDetailsLoading(false)
      }
    }
  }

  async function handleModeration(
    action: 'approved' | 'rejected' | 'remove',
    reason: string
  ) {
    if (
      !selectedReview ||
      !selectedReview.isActive ||
      mutationLock.current
    ) return

    if (
      action === 'approved' &&
      !selectedReview.isVerifiedPurchase
    ) {
      setModalError(
        'Only verified purchase reviews can be approved.'
      )
      return
    }

    if (
      action !== 'remove' &&
      selectedReview.status === action
    ) {
      setModalError('Review already has this status.')
      return
    }

    if (
      reason.trim().length > 500 ||
      (
        action !== 'approved' &&
        reason.trim().length < 3
      )
    ) {
      setModalError(
        'Reason must contain 3 to 500 characters.'
      )
      return
    }

    const token = useAuthStore.getState().token

    mutationLock.current = true
    setBusy(true)
    setModalError('')
    setSuccess('')

    try {
      const response =
        action === 'remove'
          ? await reviewService.removeReview(
              selectedReview._id,
              reason
            )
          : await reviewService.moderateReview(
              selectedReview._id,
              action,
              reason
            )

      if (!response.success) {
        throw new Error(
          response.message || 'Review update failed.'
        )
      }

      if (
        !mounted.current ||
        useAuthStore.getState().token !== token
      ) return

      setSuccess(
        response.message || 'Review updated successfully.'
      )

      setSelectedReview(null)
      refresh()

    } catch (error) {
      if (
        mounted.current &&
        useAuthStore.getState().token === token
      ) {
        setModalError(getErrorMessage(error))
      }
    } finally {
      mutationLock.current = false

      if (mounted.current) {
        setBusy(false)
      }
    }
  }

  function resetFilters() {
    setStatus('')
    setRating('')
    setPage(1)
    setLimit(10)
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500'

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Review Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor and moderate customer product reviews.
          </p>
        </div>

        <button
          onClick={refresh}
          disabled={loading || busy || detailsLoading}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>

      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      <ReviewStatsCards
        stats={stats}
        isLoading={loading}
      />

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="flex items-center gap-2 font-bold">
          <Filter size={19} />
          Filter Reviews
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <label className="space-y-2 text-sm font-medium">

            <span>Review Status</span>

            <select
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value as ReviewStatus | ''
                )
                setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

          </label>

          <label className="space-y-2 text-sm font-medium">

            <span>Star Rating</span>

            <select
              value={rating}
              onChange={(event) => {
                setRating(event.target.value)
                setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All Ratings</option>

              {[5, 4, 3, 2, 1].map((star) => (
                <option key={star} value={star}>
                  {star} {star === 1 ? 'Star' : 'Stars'}
                </option>
              ))}
            </select>

          </label>

          <label className="space-y-2 text-sm font-medium">

            <span>Rows Per Page</span>

            <select
              value={limit}
              onChange={(event) => {
                setLimit(Number(event.target.value))
                setPage(1)
              }}
              className={inputClass}
            >
              <option value={10}>10 Reviews</option>
              <option value={20}>20 Reviews</option>
              <option value={50}>50 Reviews</option>
            </select>

          </label>

          <div className="flex items-end">

            <button
              onClick={resetFilters}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Reset Filters
            </button>

          </div>

        </div>

      </div>

      <div className="flex items-center justify-between">

        <h2 className="text-lg font-bold">
          Customer Reviews
        </h2>

        <span className="text-sm text-slate-500">
          {loading
            ? 'Loading...'
            : `${pagination?.totalReviews ?? 0} reviews found`}
        </span>

      </div>

      <ReviewTable
        reviews={reviews}
        isLoading={loading}
        onView={(review) => void viewReview(review)}
      />

      {pagination && pagination.totalReviews > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">

          <p className="text-sm text-slate-500">
            Page {pagination.currentPage} of{' '}
            {pagination.totalPages}
          </p>

          <div className="flex items-center gap-3">

            <button
              disabled={
                loading ||
                !pagination.hasPreviousPage
              }
              onClick={() =>
                setPage((value) => Math.max(1, value - 1))
              }
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
            >
              <ChevronLeft size={18} />
              Previous
            </button>

            <button
              disabled={
                loading ||
                !pagination.hasNextPage
              }
              onClick={() =>
                setPage((value) => value + 1)
              }
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
            >
              Next
              <ChevronRight size={18} />
            </button>

          </div>

        </div>
      )}

      {detailsLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">

          <div className="flex items-center gap-3 rounded-2xl bg-white p-6 shadow-xl">
            <LoaderCircle
              className="animate-spin text-slate-600"
            />
            Loading review details...
          </div>

        </div>
      )}

      {selectedReview && (
        <ReviewDetailsModal
          key={selectedReview._id}
          review={selectedReview}
          busy={busy}
          error={modalError}
          onClose={() => {
            if (!mutationLock.current) {
              setSelectedReview(null)
              setModalError('')
            }
          }}
          onAction={(action, reason) =>
            void handleModeration(action, reason)
          }
        />
      )}

    </div>
  )
}

export default function ReviewsPage() {
  const token = useAuthStore((state) => state.token)

  if (!token) return null

  return <ReviewsContent key={token} />
}
