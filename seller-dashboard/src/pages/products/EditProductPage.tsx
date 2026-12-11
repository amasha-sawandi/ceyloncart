import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import axios from 'axios'

import ProductForm from '../../components/products/ProductForm'
import productService from '../../services/productService'
import categoryService from '../../services/categoryService'
import { useAuthStore } from '../../store/authStore'

import type { Category } from '../../types/category'
import type {
  Product,
  CreateProductRequest,
  UpdateProductRequest,
} from '../../types/product'

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)

  const [product, setProduct] = useState<Product | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    const loadData = async () => {
      setLoading(true)
      setError('')
      setProduct(null)

      try {
        if (!id) {
          throw new Error('Invalid product ID.')
        }

        const [item, categoryResponse] = await Promise.all([
          productService.getMyProductById(id),
          categoryService.getCategories(),
        ])

        if (!categoryResponse.success) {
          throw new Error('Unable to load categories.')
        }

        if (
          active &&
          useAuthStore.getState().token === token
        ) {
          setProduct(item)
          setCategories(
            categoryResponse.categories.filter(
              (category) => category.isActive,
            ),
          )
        }
      } catch (err) {
        if (active) {
          setError(
            axios.isAxiosError(err)
              ? err.response?.data?.message ||
                'Unable to load product.'
              : err instanceof Error
                ? err.message
                : 'Unable to load product.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadData()

    return () => {
      active = false
    }
  }, [id, token, retry])

  const handleSubmit = async (
    data: CreateProductRequest,
  ) => {
    if (!id || !product) {
      throw new Error('Product not found.')
    }

    if (
      !token ||
      useAuthStore.getState().token !== token
    ) {
      throw new Error('Your session has changed.')
    }

    const originalCategory =
      typeof product.category === 'string'
        ? product.category
        : product.category?._id

    const changes: UpdateProductRequest = {}

    if (data.name !== product.name) {
      changes.name = data.name
    }

    if (data.description !== product.description) {
      changes.description = data.description
    }

    if (data.brand !== (product.brand || '')) {
      changes.brand = data.brand
    }

    if (data.category !== originalCategory) {
      changes.category = data.category
    }

    if (data.price !== product.price) {
      changes.price = data.price
    }

    if (data.discountPrice !== product.discountPrice) {
      changes.discountPrice = data.discountPrice
    }

    if (data.stock !== product.stock) {
      changes.stock = data.stock
    }

    if (
      JSON.stringify(data.images || []) !==
      JSON.stringify(product.images || [])
    ) {
      changes.images = data.images
    }

    if (
      JSON.stringify(data.tags || []) !==
      JSON.stringify(product.tags || [])
    ) {
      changes.tags = data.tags
    }

    if (Object.keys(changes).length === 0) {
      throw new Error('No changes to save.')
    }

    try {
      const response =
        await productService.updateProduct(id, changes)

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to update product.',
        )
      }

      if (useAuthStore.getState().token === token) {
        navigate('/products', { replace: true })
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        throw new Error(
          err.response?.data?.message ||
          'Unable to confirm update. Refresh your product list before retrying.',
        )
      }

      throw err
    }
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/products')}
        className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={18} />
        Back to Products
      </button>

      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Edit Product
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Update your product information and inventory.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl bg-white p-20">
          <LoaderCircle
            size={28}
            className="animate-spin text-slate-600"
          />
          Loading product...
        </div>
      ) : error || !product ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <p className="text-red-600">
            {error || 'Product not found.'}
          </p>

          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-white"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Changes to this product may require admin
            approval again before it becomes visible
            to customers.
          </div>

          <ProductForm
            key={product._id}
            categories={categories}
            initialProduct={product}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/products')}
          />
        </>
      )}
    </div>
  )
}