import { Star } from 'lucide-react'

export default function StarRating({
  rating,
}: {
  rating: number
}) {
  return (
    <div
      className="flex items-center gap-1"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={16}
          className={
            star <= Math.round(rating)
              ? 'fill-amber-400 text-amber-400'
              : 'fill-slate-100 text-slate-300'
          }
        />
      ))}

      <span className="ml-1 text-sm font-semibold text-slate-600">
        {rating.toFixed(1)}
      </span>
    </div>
  )
}
