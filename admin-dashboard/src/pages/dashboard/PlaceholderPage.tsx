import { Construction } from 'lucide-react'

interface PlaceholderPageProps {
  title: string
  description: string
}

export default function PlaceholderPage({
  title,
  description,
}: PlaceholderPageProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">

      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">

        <Construction size={32} />

      </div>

      <h2 className="text-2xl font-bold text-slate-900">
        {title}
      </h2>

      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500">
        {description}
      </p>

      <span className="mt-6 inline-block rounded-full bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700">
        Under Development
      </span>

    </div>
  )
}