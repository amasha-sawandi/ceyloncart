import {
  Eye,
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Loader2,
} from 'lucide-react'

import type {
  SellerPayment,
} from '../../types/payment'

import {
  formatPaymentCurrency,
  formatPaymentDate,
  formatPaymentMethod,
} from '../../utils/paymentUtils'

import PaymentStatusBadge from './PaymentStatusBadge'

interface PaymentTableProps {
  payments: SellerPayment[]
  isLoading?: boolean
  onView: (payment: SellerPayment) => void
}

export default function PaymentTable({
  payments,
  isLoading = false,
  onView,
}: PaymentTableProps) {
  if (isLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2
            size={22}
            className="animate-spin"
          />

          <span>Loading payments...</span>
        </div>
      </div>
    )
  }

  if (payments.length === 0) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <div className="mb-4 rounded-full bg-slate-100 p-5">
          <CreditCard
            size={32}
            className="text-slate-400"
          />
        </div>

        <h3 className="text-lg font-semibold text-slate-800">
          No payments found
        </h3>

        <p className="mt-2 max-w-sm text-sm text-slate-500">
          No payment records match your current filters.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1200px] text-left">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              {[
                'Payment Reference',
                'Order',
                'Customer',
                'Method',
                'Amount',
                'Status',
                'Verification',
                'Date',
                'Action',
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="whitespace-nowrap px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {payments.map((payment) => (
              <tr
                key={payment._id}
                className="transition-colors hover:bg-slate-50"
              >
                <td className="px-5 py-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {payment.paymentReference}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <p className="text-sm font-medium text-slate-800">
                    {payment.order?.orderNumber ?? '—'}
                  </p>

                  <p className="mt-1 text-xs capitalize text-slate-500">
                    {payment.order?.status
                      ?.replaceAll('_', ' ') ?? '—'}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <p className="text-sm text-slate-700">
                    {payment.customerName || '—'}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2 whitespace-nowrap text-sm text-slate-600">
                    <CreditCard size={16} />

                    {formatPaymentMethod(
                      payment.paymentMethod,
                    )}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <p className="whitespace-nowrap text-sm font-bold text-slate-900">
                    {formatPaymentCurrency(payment.amount)}
                  </p>

                  {payment.refundedAmount > 0 && (
                    <p className="mt-1 whitespace-nowrap text-xs text-purple-600">
                      Refunded:{' '}
                      {formatPaymentCurrency(
                        payment.refundedAmount,
                      )}
                    </p>
                  )}
                </td>

                <td className="whitespace-nowrap px-5 py-4">
                  <PaymentStatusBadge
                    status={payment.status}
                  />
                </td>

                <td className="px-5 py-4">
                  {payment.verified ? (
                    <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-emerald-600">
                      <ShieldCheck size={17} />
                      Verified
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-amber-600">
                      <ShieldAlert size={17} />
                      Unverified
                    </div>
                  )}
                </td>

                <td className="px-5 py-4">
                  <p className="whitespace-nowrap text-xs text-slate-500">
                    {formatPaymentDate(payment.createdAt)}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <button
                    type="button"
                    onClick={() => onView(payment)}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-slate-500"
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
    </div>
  )
}