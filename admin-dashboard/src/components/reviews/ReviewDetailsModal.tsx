import { useState } from 'react'

import {
  X,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Trash2,
} from 'lucide-react'

import type { Review } from '../../types/review'

import StarRating from './StarRating'
import ReviewStatusBadge from './ReviewStatusBadge'

type Action = 'approved' | 'rejected' | 'remove'

interface Props {
  review: Review
  busy: boolean
  error: string
  onClose: () => void
  onAction: (
    action: Action,
    reason: string
  ) => void
}

export default function ReviewDetailsModal({
  review,
  busy,
  error,
  onClose,
  onAction,
}: Props) {
  const [action, setAction] =
    useState<Action | null>(null)

  const [reason, setReason] = useState('')

  const requiresReason =
    action === 'rejected' || action === 'remove'

  const canSubmit =
    action !== null &&
    !busy &&
    (
      !requiresReason ||
      (
        reason.trim().length >= 3 &&
        reason.trim().length <= 500
      )
    )

  function selectAction(value: Action) {
    setAction(value)
    setReason('')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
      >

        <div className="flex items-center justify-between border-b border-slate-200 p-5">

          <h2 id="review-title" className="text-xl font-bold">
            Review Details
          </h2>

          <button
            disabled={busy}
            onClick={onClose}
            aria-label="Close review details"
            className="rounded-lg p-2 hover:bg-slate-100"
          >
            <X size={22} />
          </button>

        </div>

        <div className="space-y-5 p-6">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <StarRating rating={review.rating} />
            <ReviewStatusBadge status={review.status} />
          </div>

          {review.isVerifiedPurchase && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
              <ShieldCheck size={18} />
              Verified Purchase
            </div>
          )}

          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">

            {[
              ['Product', review.product?.name],
              ['Customer', review.customer?.name],
              ['Customer Email', review.customer?.email],
              ['Seller', review.seller?.name],
              ['Order Number', review.order?.orderNumber],
              ['Payment Status', review.order?.paymentStatus],
              [
                'Submitted',
                new Date(review.createdAt).toLocaleString(
                  'en-GB',
                  { timeZone: 'Asia/Colombo' }
                ),
              ],
              ['Edited', review.isEdited ? 'Yes' : 'No'],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-xs text-slate-500">
                  {label}
                </p>

                <p className="mt-1 break-words text-sm font-semibold">
                  {value || '—'}
                </p>
              </div>
            ))}

          </div>

          <div>
            <h3 className="font-bold">
              {review.title || 'Customer Review'}
            </h3>

            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
              {review.comment}
            </p>
          </div>

          {review.moderationReason && (
            <div className="rounded-xl bg-amber-50 p-4">

              <p className="text-sm font-semibold text-amber-800">
                Moderation Reason
              </p>

              <p className="mt-2 break-words text-sm text-amber-700">
                {review.moderationReason}
              </p>

            </div>
          )}

          {review.moderatedBy && (
            <p className="text-sm text-slate-500">
              Moderated by: {review.moderatedBy.name}
            </p>
          )}

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {review.isActive && !action && (
            <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-5">

              {review.status !== 'approved' &&
                review.isVerifiedPurchase && (
                  <button
                    disabled={busy}
                    onClick={() => selectAction('approved')}
                    className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white"
                  >
                    <CheckCircle2 size={18} />
                    Approve
                  </button>
                )}

              {review.status !== 'rejected' && (
                <button
                  disabled={busy}
                  onClick={() => selectAction('rejected')}
                  className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                >
                  <XCircle size={18} />
                  Reject
                </button>
              )}

              <button
                disabled={busy}
                onClick={() => selectAction('remove')}
                className="flex items-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600"
              >
                <Trash2 size={18} />
                Remove
              </button>

            </div>
          )}

          {action && (
            <div className="space-y-4 rounded-xl border border-slate-200 p-4">

              <h3 className="font-bold">
                {action === 'approved'
                  ? 'Approve Review'
                  : action === 'rejected'
                    ? 'Reject Review'
                    : 'Remove Review'}
              </h3>

              <p className="text-sm text-slate-500">
                {action === 'approved'
                  ? 'This review will be eligible for public display and included in product ratings.'
                  : action === 'rejected'
                    ? 'This review will not appear publicly.'
                    : 'This review will be removed from active reviews. No restore action is available.'}
              </p>

              {requiresReason && (
                <label className="block text-sm font-medium">

                  Reason

                  <textarea
                    rows={3}
                    minLength={3}
                    maxLength={500}
                    value={reason}
                    disabled={busy}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="Enter a clear moderation reason..."
                    className="mt-2 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-slate-500"
                  />

                  <span className="text-xs text-slate-400">
                    {reason.length}/500 characters
                  </span>

                </label>
              )}

              <div className="flex justify-end gap-3">

                <button
                  disabled={busy}
                  onClick={() => setAction(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  disabled={!canSubmit}
                  onClick={() => onAction(action, reason.trim())}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                    action === 'approved'
                      ? 'bg-emerald-600'
                      : 'bg-red-600'
                  }`}
                >
                  {busy ? 'Saving...' : 'Confirm'}
                </button>

              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  )
}
