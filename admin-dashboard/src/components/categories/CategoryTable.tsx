import {
  Layers,
  Eye,
  Pencil,
  Trash2,
  LoaderCircle,
} from 'lucide-react'

import type { Category } from '../../types/category'
import CategoryStatusBadge from './CategoryStatusBadge'

interface Props {
  categories: Category[]
  allCategories: Category[]
  isLoading: boolean
  busy: boolean
  onView: (category: Category) => void
  onEdit: (category: Category) => void
  onDelete: (category: Category) => void
}

export default function CategoryTable({
  categories,
  allCategories,
  isLoading,
  busy,
  onView,
  onEdit,
  onDelete,
}: Props) {
  function getParentName(category: Category) {
    if (!category.parentCategory) return '—'

    if (typeof category.parentCategory === 'string') {
      return allCategories.find(
        (item) => item._id === category.parentCategory
      )?.name || 'Unavailable'
    }

    return category.parentCategory.name
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <LoaderCircle className="mx-auto mb-3 animate-spin text-slate-500" />

        <p className="text-sm text-slate-500">
          Loading categories...
        </p>
      </div>
    )
  }

  if (!categories.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
        <Layers size={42} className="mx-auto mb-4 text-slate-400" />

        <h3 className="font-semibold text-slate-900">
          No categories found
        </h3>

        <p className="mt-2 text-sm text-slate-500">
          Create a category or change your filters.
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
              'Category',
              'Type',
              'Parent Category',
              'Subcategories',
              'Status',
              'Actions',
            ].map((heading) => (
              <th key={heading} className="px-5 py-4">
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {categories.map((category) => {
            const childCount = allCategories.filter((item) => {
              const parentId =
                typeof item.parentCategory === 'string'
                  ? item.parentCategory
                  : item.parentCategory?._id

              return parentId === category._id
            }).length

            return (
              <tr key={category._id} className="hover:bg-slate-50">

                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">

                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Layers className="text-slate-400" />
                      )}
                    </div>

                    <div>
                      <p className="max-w-56 truncate font-semibold text-slate-900">
                        {category.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {category.slug}
                      </p>
                    </div>

                  </div>
                </td>

                <td className="px-5 py-4">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                    category.parentCategory
                      ? 'bg-violet-50 text-violet-700'
                      : 'bg-blue-50 text-blue-700'
                  }`}>
                    {category.parentCategory
                      ? 'Subcategory'
                      : 'Main Category'}
                  </span>
                </td>

                <td className="px-5 py-4 text-slate-600">
                  {getParentName(category)}
                </td>

                <td className="px-5 py-4 font-medium text-slate-700">
                  {childCount}
                </td>

                <td className="px-5 py-4">
                  <CategoryStatusBadge isActive={category.isActive} />
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">

                    <button
                      type="button"
                      title="View category"
                      aria-label={`View ${category.name}`}
                      onClick={() => onView(category)}
                      className="rounded-lg bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
                    >
                      <Eye size={18} />
                    </button>

                    <button
                      type="button"
                      title="Edit category"
                      aria-label={`Edit ${category.name}`}
                      disabled={busy}
                      onClick={() => onEdit(category)}
                      className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100 disabled:opacity-50"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      type="button"
                      title={childCount
                        ? 'Remove subcategories first'
                        : 'Delete category'}
                      aria-label={`Delete ${category.name}`}
                      disabled={busy || childCount > 0}
                      onClick={() => onDelete(category)}
                      className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 disabled:opacity-40"
                    >
                      <Trash2 size={18} />
                    </button>

                  </div>
                </td>

              </tr>
            )
          })}
        </tbody>

      </table>
    </div>
  )
}
