import { useState, useRef } from 'react'
import { Undo2 } from 'lucide-react'

import type { Payment } from '../../types/payment'
import type { Refund } from '../../types/refund'

import refundService from '../../services/refundService'
import PaymentStatusBadge from './PaymentStatusBadge'
import { useAuthStore } from '../../store/authStore'

import {
  formatCurrency,
  formatDate,
  getPaymentError,
} from '../../utils/paymentUtils'

interface Props {
  payment: Payment
  onRefresh: () => void
}

export default function RefundManagement({
  payment,
  onRefresh,
}: Props) {
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedRefund, setSelectedRefund] =
    useState<Refund | null>(null)

  const [reference, setReference] = useState('')
  const [returned, setReturned] = useState(false)

  const lock = useRef(false)

  const refunds = payment.refunds ?? []

  const available = Math.max(
    0,
    Math.round(
      (payment.amount - payment.refundedAmount) * 100
    ) / 100
  )

  const activeRefund = refunds.some(
    (refund) =>
      ['pending', 'processing'].includes(refund.status)
  )

  const eligible =
    payment.paymentMethod === 'cod' &&
    payment.paymentGateway === 'manual' &&
    payment.verified &&
    Boolean(payment.sellerOrder) &&
    ['paid', 'partially_refunded'].includes(payment.status)

  const canCreate =
    eligible && available > 0 && !activeRefund

  async function runAction(
    action: () => Promise<{
      success: boolean
      message?: string
    }>
  ) {
    if (lock.current) return

    const token = useAuthStore.getState().token

    lock.current = true
    setBusy(true)
    setError('')
    setSuccess('')

    try {
      const response = await action()

      if (!response.success) {
        throw new Error(response.message || 'Refund action failed.')
      }

      if (useAuthStore.getState().token !== token) return

      setSuccess(response.message || 'Refund updated successfully.')
      setShowForm(false)
      setSelectedRefund(null)
      setAmount('')
      setReason('')
      setReference('')
      setReturned(false)

      onRefresh()

    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getPaymentError(error))
      }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function createRefund() {
    const value = Number(amount)

    if (!canCreate || !payment.sellerOrder) return

    if (
      !/^\d+(\.\d{1,2})?$/.test(amount.trim()) ||
      !Number.isFinite(value) ||
      value <= 0 ||
      value > available
    ) {
      setError('Enter a valid refund amount.')
      return
    }

    if (!reason.trim() || reason.trim().length > 500) {
      setError('Enter a valid refund reason.')
      return
    }

    const sellerOrderId = payment.sellerOrder

    void runAction(() =>
      refundService.createRefund(payment._id, {
        sellerOrderId,
        amount: value,
        reason: reason.trim(),
      })
    )
  }

  function processRefund(refund: Refund) {
    if (!eligible || refund.status !== 'pending') return

    if (!window.confirm(
      'Start manual refund processing? No money will be transferred automatically.'
    )) return

    void runAction(() =>
      refundService.processRefund(payment._id, refund._id)
    )
  }

  function confirmRefund() {
    if (
      !eligible ||
      !selectedRefund ||
      selectedRefund.status !== 'processing' ||
      !returned ||
      !reference.trim() ||
      reference.trim().length > 100
    ) return

    void runAction(() =>
      refundService.confirmRefund(
        payment._id,
        selectedRefund._id,
        reference.trim()
      )
    )
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-500'

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Undo2 size={22} />
          Refund Management
        </h2>

        {canCreate && (
          <button
            disabled={busy}
            onClick={() => {
              setShowForm(true)
              setError('')
            }}
            className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            Create Refund Request
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">

        {[
          ['Payment Amount', payment.amount],
          ['Total Refunded', payment.refundedAmount],
          ['Remaining Balance', available],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-xl bg-slate-50 p-4"
          >
            <p className="text-sm text-slate-500">
              {label}
            </p>

            <p className="mt-2 text-lg font-bold">
              {formatCurrency(Number(value))}
            </p>
          </div>
        ))}

      </div>

      {payment.paymentMethod === 'card' && (
        <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
          Online refund integration is not enabled.
          Card refund actions are unavailable.
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {showForm && canCreate && (
        <div className="space-y-4 rounded-xl border border-slate-200 p-5">

          <h3 className="font-bold">
            New Refund Request
          </h3>

          <label className="block text-sm font-medium">
            Refund Amount (LKR)
            <input
              type="number"
              min="0.01"
              max={available}
              step="0.01"
              value={amount}
              disabled={busy}
              onChange={(event) => setAmount(event.target.value)}
              className={`${inputClass} mt-2`}
            />
          </label>

          <label className="block text-sm font-medium">
            Refund Reason
            <textarea
              rows={3}
              maxLength={500}
              value={reason}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
              className={`${inputClass} mt-2`}
            />
          </label>

          <div className="flex justify-end gap-3">

            <button
              disabled={busy}
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
              disabled={busy || !amount || !reason.trim()}
              onClick={createRefund}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Submit Request'}
            </button>

          </div>
        </div>
      )}

      <h3 className="font-semibold">
        Refund History ({refunds.length})
      </h3>

      {!refunds.length && (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
          No refund requests found.
        </p>
      )}

      {refunds.map((refund) => (
        <div
          key={refund._id}
          className="space-y-3 rounded-xl border border-slate-200 p-4"
        >

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="break-all text-sm font-semibold">
                {refund.refundReference}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {formatDate(refund.createdAt)}
              </p>
            </div>

            <PaymentStatusBadge status={refund.status} />
          </div>

          <p className="text-lg font-bold">
            {formatCurrency(refund.amount)}
          </p>

          <p className="break-words text-sm text-slate-600">
            Reason: {refund.reason}
          </p>

          {refund.gatewayRefundId && (
            <p className="break-all text-sm text-slate-600">
              Transaction Reference: {refund.gatewayRefundId}
            </p>
          )}

          {refund.processedAt && (
            <p className="text-xs text-slate-500">
              Processed: {formatDate(refund.processedAt)}
            </p>
          )}

          {eligible && refund.status === 'pending' && (
            <button
              disabled={busy}
              onClick={() => processRefund(refund)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Start Processing
            </button>
          )}

          {eligible && refund.status === 'processing' && (
            <button
              disabled={busy}
              onClick={() => {
                setSelectedRefund(refund)
                setReference('')
                setReturned(false)
                setError('')
              }}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Record Completed Refund
            </button>
          )}

        </div>
      ))}

      {selectedRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="refund-title"
            className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl"
          >

            <h2 id="refund-title" className="text-xl font-bold">
              Confirm Manual Refund
            </h2>

            <p className="text-lg font-bold">
              {formatCurrency(selectedRefund.amount)}
            </p>

            <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              This action only records a completed refund.
              It does not transfer money to the customer.
            </div>

            <label className="block text-sm font-medium">
              Transaction Reference

              <input
                value={reference}
                maxLength={100}
                disabled={busy}
                onChange={(event) => setReference(event.target.value)}
                className={`${inputClass} mt-2`}
              />
            </label>

            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={returned}
                disabled={busy}
                onChange={(event) => setReturned(event.target.checked)}
                className="mt-1"
              />

              I confirm that the refund amount has already
              been returned to the customer externally.
            </label>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3">

              <button
                disabled={busy}
                onClick={() => setSelectedRefund(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
              >
                Cancel
              </button>

              <button
                disabled={busy || !returned || !reference.trim()}
                onClick={confirmRefund}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? 'Saving...' : 'Confirm Refund'}
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  )
}
