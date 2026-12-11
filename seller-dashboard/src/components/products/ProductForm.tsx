import { useRef, useState } from 'react'
import type { FormEvent } from 'react'

import {
  Save,
  LoaderCircle,
  AlertCircle,
  Info,
} from 'lucide-react'

import ImageUploader from './ImageUploader'

import type { Category } from '../../types/category'
import type {
  Product,
  CreateProductRequest,
} from '../../types/product'

interface Props {
  categories: Category[]
  initialProduct?: Product
  onSubmit: (data: CreateProductRequest) => Promise<void>
  onCancel: () => void
}

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-slate-500 disabled:bg-slate-100'

const labelClass =
  'mb-2 block text-sm font-semibold text-slate-700'

export default function ProductForm({
  categories,
  initialProduct,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(
    initialProduct?.name || '',
  )

  const [brand, setBrand] = useState(
    initialProduct?.brand || '',
  )

  const [description, setDescription] = useState(
    initialProduct?.description || '',
  )

  const [category, setCategory] = useState(
    typeof initialProduct?.category === 'string'
      ? initialProduct.category
      : initialProduct?.category?._id || '',
  )

  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : '',
  )

  const [discountPrice, setDiscountPrice] = useState(
    initialProduct?.discountPrice != null
      ? String(initialProduct.discountPrice)
      : '',
  )

  const [stock, setStock] = useState(
    initialProduct ? String(initialProduct.stock) : '',
  )

  const [tags, setTags] = useState(
    initialProduct?.tags?.join(', ') || '',
  )

  const [images, setImages] = useState<string[]>(
    initialProduct?.images?.filter(Boolean) || [],
  )

  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const submitLock = useRef(false)

  const busy = saving || uploading

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (submitLock.current || uploading) return

    setError('')

    const regularPrice = Number(price)

    const discount = discountPrice.trim()
      ? Number(discountPrice)
      : null

    const quantity = Number(stock)

    if (name.trim().length < 3) {
      setError('Enter a valid product name.')
      return
    }

    if (description.trim().length < 10) {
      setError('Description must contain at least 10 characters.')
      return
    }

    if (
      !categories.some(
        (item) => item._id === category && item.isActive,
      )
    ) {
      setError('Please select an active category.')
      return
    }

    if (
      !price.trim() ||
      !Number.isFinite(regularPrice) ||
      regularPrice <= 0
    ) {
      setError('Enter a valid regular price.')
      return
    }

    if (
      discount !== null &&
      (
        !Number.isFinite(discount) ||
        discount <= 0 ||
        discount >= regularPrice
      )
    ) {
      setError('Discount price must be lower than regular price.')
      return
    }

    if (
      !stock.trim() ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      setError('Enter a valid stock quantity.')
      return
    }

    if (images.length === 0) {
      setError('Please upload at least one product image.')
      return
    }

    const data: CreateProductRequest = {
      name: name.trim(),
      brand: brand.trim(),
      description: description.trim(),
      category,
      price: regularPrice,
      discountPrice: discount,
      stock: quantity,
      images,
      tags: [
        ...new Set(
          tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        ),
      ],
    }

    submitLock.current = true
    setSaving(true)

    try {
      await onSubmit(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save product.',
      )
    } finally {
      submitLock.current = false
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6"
    >
      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={20} className="shrink-0" />
          {error}
        </div>
      )}

      <fieldset
        disabled={busy}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Basic Information
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Enter your product details.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="name" className={labelClass}>
              Product Name *
            </label>

            <input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Samsung Galaxy S25"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="brand" className={labelClass}>
              Brand
            </label>

            <input
              id="brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Samsung"
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="category" className={labelClass}>
              Category *
            </label>

            <select
              id="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputClass}
            >
              <option value="">Select a category</option>

              {categories
                .filter((item) => item.isActive)
                .map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="description"
              className={labelClass}
            >
              Description *
            </label>

            <textarea
              id="description"
              required
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your product..."
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tags" className={labelClass}>
              Product Tags
            </label>

            <input
              id="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Samsung, Smartphone, Android"
              className={inputClass}
            />

            <p className="mt-2 text-xs text-slate-400">
              Separate tags using commas.
            </p>
          </div>
        </div>
      </fieldset>

      <fieldset
        disabled={busy}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900">
          Pricing & Inventory
        </h2>

        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <label htmlFor="price" className={labelClass}>
              Regular Price (Rs.) *
            </label>

            <input
              id="price"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="180000"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="discount" className={labelClass}>
              Discount Price (Rs.)
            </label>

            <input
              id="discount"
              type="number"
              min="0.01"
              step="0.01"
              value={discountPrice}
              onChange={(e) => setDiscountPrice(e.target.value)}
              placeholder="165000"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="stock" className={labelClass}>
              Stock Quantity *
            </label>

            <input
              id="stock"
              type="number"
              min="0"
              step="1"
              required
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="30"
              className={inputClass}
            />
          </div>
        </div>
      </fieldset>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <ImageUploader
          images={images}
          onChange={setImages}
          disabled={saving}
          onUploadingChange={setUploading}
        />
      </section>

      <div className="flex items-start gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
        <Info size={20} className="shrink-0" />

        <p>
          Products must be approved by an administrator
          before they become available to customers.
        </p>
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={busy}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? (
            <LoaderCircle
              size={18}
              className="animate-spin"
            />
          ) : (
            <Save size={18} />
          )}

          {saving
            ? 'Saving...'
            : initialProduct
              ? 'Save Changes'
              : 'Create Product'}
        </button>
      </div>
    </form>
  )
}