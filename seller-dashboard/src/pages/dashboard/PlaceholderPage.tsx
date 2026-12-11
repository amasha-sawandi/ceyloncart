import { Construction, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PlaceholderPageProps {
  title: string
  description: string
}

export default function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          {title}
        </h1>

        <p className="mt-2 text-slate-500">
          {description}
        </p>
      </div>

      <div className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="rounded-2xl bg-slate-100 p-5 text-slate-500">
          <Construction size={40} />
        </div>

        <h2 className="mt-5 text-xl font-bold text-slate-800">
          Module Under Development
        </h2>

        <p className="mt-2 max-w-md text-sm text-slate-500">
          This module will be connected to the CeylonCart
          backend in the upcoming development steps.
        </p>

        <Link
          to="/dashboard"
          className="mt-6 flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>
      </div>
    </div>
  )
}