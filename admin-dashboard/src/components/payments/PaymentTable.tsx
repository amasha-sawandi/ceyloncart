import {
  Eye,
  CreditCard,
  LoaderCircle,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import type { Payment } from '../../types/payment'

import {
  formatCurrency,
  formatDate,
  formatMethod,
} from '../../utils/paymentUtils'

import PaymentStatusBadge from './PaymentStatusBadge'

interface Props {
  payments: Payment[]
  isLoading: boolean
}

export default function PaymentTable({
  payments,
  isLoading,
}: Props) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <LoaderCircle className="mx-auto mb-3 animate-spin text-slate-500" />
        <p className="text-sm text-slate-500">
          Loading payments...
        </p>
      </div>
    )
  }

  if (!payments.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <CreditCard size={40} className="mx-auto mb-3 text-slate-400" />
        <h3 className="font-semibold">No payments found</h3>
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
              'Payment Reference',
              'Customer',
              'Order',
              'Method',
              'Amount',
              'Status',
              'Verification',
              'Actions',
            ].map((heading) => (
              <th key={heading} className="px-5 py-4">
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {payments.map((payment) => {
            const customer =
              typeof payment.customer === 'object'
                ? payment.customer
                : null

            const order =
              typeof payment.order === 'object'
                ? payment.order
                : null

            return (
              <tr key={payment._id} className="hover:bg-slate-50">

                <td className="px-5 py-4">
                  <p className="font-semibold text-slate-900">
                    {payment.paymentReference}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(payment.createdAt)}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <p className="font-medium">
                    {customer?.name || 'Unavailable'}
                  </p>

                  <p className="text-xs text-slate-500">
                    {customer?.email || '—'}
                  </p>
                </td>

                <td className="px-5 py-4">
                  {order?.orderNumber || '—'}
                </td>

                <td className="px-5 py-4">
                  {formatMethod(payment.paymentMethod)}
                </td>

                <td className="px-5 py-4">
                  <p className="font-semibold">
                    {formatCurrency(payment.amount)}
                  </p>

                  {payment.refundedAmount > 0 && (
                    <p className="mt-1 text-xs text-violet-600">
                      Refunded: {formatCurrency(payment.refundedAmount)}
                    </p>
                  )}
                </td>

                <td className="px-5 py-4">
                  <PaymentStatusBadge status={payment.status} />
                </td>

                <td className="px-5 py-4">
                  {payment.verified ? (
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-600">
                      <ShieldCheck size={16} />
                      Verified
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-amber-600">
                      <ShieldAlert size={16} />
                      Unverified
                    </span>
                  )}
                </td>

                <td className="px-5 py-4">
                  <Link
                    to={`/payments/${payment._id}`}
                    aria-label={`View ${payment.paymentReference}`}
                    title="View payment"
                    className="inline-flex rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                  >
                    <Eye size={18} />
                  </Link>
                </td>

              </tr>
            )
          })}
        </tbody>

      </table>
    </div>
  )
}
