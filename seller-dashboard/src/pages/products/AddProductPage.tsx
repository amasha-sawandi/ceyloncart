import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import axios from 'axios'

import ProductForm from '../../components/products/ProductForm'

import categoryService from '../../services/categoryService'
import productService from '../../services/productService'

import { useAuthStore } from '../../store/authStore'

import type { Category } from '../../types/category'
import type {
  CreateProductRequest,
} from '../../types/product'

export default function AddProductPage() {
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    const loadCategories = async () => {
      setLoading(true)
      setError('')

      try {
        const response =
          await categoryService.getCategories()

        if (!response.success) {
          throw new Error(
            response.message || 'Unable to load categories.',
          )
        }

        if (active) {
          setCategories(
            response.categories.filter(
              (item) => item.isActive,
            ),
          )
        }
      } catch {
        if (active) {
          setError('Unable to load product categories.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadCategories()

    return () => {
      active = false
    }
  }, [retry, token])

  const handleSubmit = async (
    data: CreateProductRequest,
  ) => {
    try {
      if (
        !token ||
        useAuthStore.getState().token !== token
      ) {
        throw new Error('Your session has changed.')
      }

      const response =
        await productService.createProduct(data)

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to create product.',
        )
      }

      if (useAuthStore.getState().token === token) {
        navigate('/products', { replace: true })
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        throw new Error(
          err.response?.data?.message ||
          'Unable to confirm product creation. Check your product list before retrying.',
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
          Add New Product
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Create a new listing for your CeylonCart store.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl bg-white p-20">
          <LoaderCircle
            size={28}
            className="animate-spin text-slate-600"
          />

          Loading categories...
        </div>
      ) : error ? (
        <div className="rounded-2xl bg-white p-10 text-center">
          <p className="text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-white"
          >
            Try Again
          </button>
        </div>
      ) : (
        <ProductForm
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/products')}
        />
      )}
    </div>
  )
}