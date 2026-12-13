import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  X,
  Image,
  Save,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'

import type {
  Category,
  CategoryRequest,
} from '../../types/category'

interface Props {
  category: Category | null
  categories: Category[]
  isSaving: boolean
  onClose: () => void
  onSubmit: (data: CategoryRequest) => Promise<void>
}

export default function CategoryForm({
  category,
  categories,
  isSaving,
  onClose,
  onSubmit,
}: Props) {
  const [name, setName] = useState(category?.name ?? '')
  const [description, setDescription] = useState(
    category?.description ?? ''
  )
  const [image, setImage] = useState(category?.image ?? '')

  const [parentCategory, setParentCategory] = useState(
    typeof category?.parentCategory === 'string'
      ? category.parentCategory
      : category?.parentCategory?._id ?? ''
  )

  const [error, setError] = useState('')
  const [imageFailed, setImageFailed] = useState(false)

  const parentOptions = categories.filter(
    (item) => !item.parentCategory && item.isActive
  )

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isSaving) return

    setError('')

    if (!name.trim() || name.trim().length > 100) {
      setError('Category name must contain 1 to 100 characters.')
      return
    }

    if (description.trim().length > 1000) {
      setError('Description cannot exceed 1000 characters.')
      return
    }

    if (image.trim()) {
      try {
        const url = new URL(image.trim())

        if (url.protocol !== 'https:') {
          throw new Error('Invalid URL')
        }
      } catch {
        setError('Please enter a valid HTTPS image URL.')
        return
      }
    }

    await onSubmit({
      name: name.trim(),
      description: description.trim(),
      image: image.trim(),
      ...(!category
        ? { parentCategory: parentCategory || null }
        : {}),
    })
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-slate-500 disabled:bg-slate-100'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={category ? 'Edit category' : 'Add category'}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {category ? 'Edit Category' : 'Add Category'}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage your marketplace category information.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close form"
            disabled={isSaving}
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>
            <label htmlFor="category-name" className="mb-2 block text-sm font-medium text-slate-700">
              Category Name *
            </label>

            <input
              id="category-name"
              required
              maxLength={100}
              value={name}
              disabled={isSaving}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Electronics"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="category-parent" className="mb-2 block text-sm font-medium text-slate-700">
              Parent Category
            </label>

            <select
              id="category-parent"
              value={parentCategory}
              disabled={isSaving || !!category}
              onChange={(event) => setParentCategory(event.target.value)}
              className={inputClass}
            >
              <option value="">None — Main Category</option>

              {parentOptions.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}

              {category &&
                parentCategory &&
                !parentOptions.some((item) => item._id === parentCategory) && (
                  <option value={parentCategory}>
                    Existing parent category
                  </option>
                )}
            </select>

            <p className="mt-1 text-xs text-slate-500">
              {category
                ? 'Parent category cannot be changed after creation.'
                : 'Select a main category to create a subcategory.'}
            </p>
          </div>

          <div>
            <label htmlFor="category-description" className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>

            <textarea
              id="category-description"
              rows={4}
              maxLength={1000}
              value={description}
              disabled={isSaving}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Enter category description..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="category-image" className="mb-2 block text-sm font-medium text-slate-700">
              Image URL
            </label>

            <input
              id="category-image"
              type="url"
              value={image}
              disabled={isSaving}
              onChange={(event) => {
                setImage(event.target.value)
                setImageFailed(false)
              }}
              placeholder="https://..."
              className={inputClass}
            />

            <div className="mt-3 flex h-36 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">

              {image.trim().startsWith('https://') && !imageFailed ? (
                <img
                  src={image.trim()}
                  alt="Category preview"
                  onError={() => setImageFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="text-center text-slate-400">
                  <Image size={32} className="mx-auto mb-2" />

                  <p className="text-xs">
                    {imageFailed
                      ? 'Unable to load image'
                      : 'Category image preview'}
                  </p>
                </div>
              )}

            </div>
          </div>

          <div className="flex gap-3 border-t border-slate-100 pt-5">

            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {isSaving ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}

              {isSaving
                ? 'Saving...'
                : category
                  ? 'Save Changes'
                  : 'Create Category'}
            </button>

          </div>

        </form>
      </div>
    </div>
  )
}
