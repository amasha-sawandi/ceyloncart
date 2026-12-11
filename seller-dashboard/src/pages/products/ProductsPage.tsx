import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import axios from 'axios'
import { useNavigate } from 'react-router-dom'

import {
  Package,
  CheckCircle2,
  Clock3,
  XCircle,
  Plus,
  Search,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Trash2,
} from 'lucide-react'

import ProductTable from '../../components/products/ProductTable'

import productService from '../../services/productService'
import categoryService from '../../services/categoryService'

import { useAuthStore } from '../../store/authStore'

import type {
  Product,
  ProductStatusFilter,
  ProductStockFilter,
  ProductSort,
} from '../../types/product'

import type { Category } from '../../types/category'

const inputClass =
  'rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-slate-500'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      'Unable to connect to the server.'
    )
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

export default function ProductsPage() {
  const navigate = useNavigate()
  const token = useAuthStore((state) => state.token)

  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [notice, setNotice] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] =
    useState<ProductStatusFilter>('all')

  const [stock, setStock] =
    useState<ProductStockFilter>('all')

  const [category, setCategory] = useState('all')

  const [sort, setSort] =
    useState<ProductSort>('newest')

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null)

  const [deletingId, setDeletingId] =
    useState<string | null>(null)

  const requestVersion = useRef(0)
  const deleteLock = useRef(false)

  const loadProducts = useCallback(async () => {
    const version = ++requestVersion.current

    setLoading(true)
    setError('')

    try {
      const [productResponse, categoryResponse] =
        await Promise.all([
          productService.getMyProducts(),
          categoryService.getCategories(),
        ])

      if (
        version !== requestVersion.current ||
        useAuthStore.getState().token !== token
      ) {
        return
      }

      if (
        !productResponse.success ||
        !Array.isArray(productResponse.products)
      ) {
        throw new Error(
          productResponse.message ||
          'Unable to load products.',
        )
      }

      if (
        !categoryResponse.success ||
        !Array.isArray(categoryResponse.categories)
      ) {
        throw new Error(
          categoryResponse.message ||
          'Unable to load categories.',
        )
      }

      setProducts(productResponse.products)
      setCategories(categoryResponse.categories)
    } catch (err) {
      if (
        version === requestVersion.current &&
        useAuthStore.getState().token === token
      ) {
        setError(getErrorMessage(err))
      }
    } finally {
      if (
        version === requestVersion.current &&
        useAuthStore.getState().token === token
      ) {
        setLoading(false)
      }
    }
  }, [token])

  useEffect(() => {
    void loadProducts()

    return () => {
      requestVersion.current++
    }
  }, [loadProducts])

  const statistics = useMemo(() => {
    return {
      total: products.length,
      approved: products.filter(
        (item) => item.status === 'approved',
      ).length,
      pending: products.filter(
        (item) => item.status === 'pending',
      ).length,
      rejected: products.filter(
        (item) => item.status === 'rejected',
      ).length,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    const result = products.filter((product) => {
      const categoryId =
        typeof product.category === 'string'
          ? product.category
          : product.category?._id

      const categoryName =
        typeof product.category === 'object'
          ? product.category?.name || ''
          : categories.find(
              (item) => item._id === categoryId,
            )?.name || ''

      const matchesSearch =
        !query ||
        [
          product.name,
          product.brand,
          product.sku,
          categoryName,
        ].some((value) =>
          (value || '').toLowerCase().includes(query),
        )

      const matchesStatus =
        status === 'all' ||
        product.status === status

      const matchesCategory =
        category === 'all' ||
        categoryId === category

      const matchesStock =
        stock === 'all' ||
        (stock === 'in-stock' && product.stock > 0) ||
        (stock === 'low-stock' &&
          product.stock > 0 &&
          product.stock <= 5) ||
        (stock === 'out-of-stock' &&
          product.stock === 0)

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory &&
        matchesStock
      )
    })

    const price = (product: Product) =>
      product.discountPrice !== null &&
      product.discountPrice > 0 &&
      product.discountPrice < product.price
        ? product.discountPrice
        : product.price

    return result.sort((a, b) => {
      switch (sort) {
        case 'oldest':
          return (
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
          )

        case 'name-asc':
          return a.name.localeCompare(b.name)

        case 'name-desc':
          return b.name.localeCompare(a.name)

        case 'price-asc':
          return price(a) - price(b)

        case 'price-desc':
          return price(b) - price(a)

        case 'stock-asc':
          return a.stock - b.stock

        case 'stock-desc':
          return b.stock - a.stock

        default:
          return (
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
          )
      }
    })
  }, [
    products,
    categories,
    search,
    status,
    category,
    stock,
    sort,
  ])

  const resetFilters = () => {
    setSearch('')
    setStatus('all')
    setStock('all')
    setCategory('all')
    setSort('newest')
  }

  const handleDelete = async () => {
    if (!selectedProduct || deleteLock.current) {
      return
    }

    deleteLock.current = true

    const productId = selectedProduct._id
    const ownerToken = token

    setDeletingId(productId)
    setError('')
    setSuccess('')
    setNotice('')

    try {
      const response =
        await productService.deleteProduct(productId)

      if (useAuthStore.getState().token !== ownerToken) {
        return
      }

      if (!response.success) {
        throw new Error(
          response.message || 'Delete failed.',
        )
      }

      setSelectedProduct(null)

      setSuccess(
        response.message ||
        'Product deleted successfully.',
      )

      await loadProducts()
    } catch (err) {
      if (useAuthStore.getState().token === ownerToken) {
        setError(getErrorMessage(err))
        setSelectedProduct(null)
      }
    } finally {
      deleteLock.current = false
      setDeletingId(null)
    }
  }

  const cards = [
    {
      label: 'Total Products',
      value: statistics.total,
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Approved',
      value: statistics.approved,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Pending',
      value: statistics.pending,
      icon: Clock3,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Rejected',
      value: statistics.rejected,
      icon: XCircle,
      color: 'bg-red-50 text-red-600',
    },
  ]

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Product Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your product listings and inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/products/add')}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Plus size={20} />
          Add Product
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">
          {notice}

          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss message"
          >
            <XCircle size={18} />
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                {card.label}
              </p>

              <div className={`rounded-xl p-3 ${card.color}`}>
                <card.icon size={22} />
              </div>
            </div>

            <p className="mt-4 text-3xl font-bold text-slate-900">
              {loading || error ? '—' : card.value}
            </p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-4 border-b border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                All Products
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Showing {filteredProducts.length} of{' '}
                {products.length} loaded products
              </p>
            </div>

            <button
              type="button"
              disabled={loading || deletingId !== null}
              onClick={() => void loadProducts()}
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={17}
                className={loading ? 'animate-spin' : ''}
              />
              Refresh
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search products..."
                aria-label="Search products"
                className={`${inputClass} w-full pl-11`}
              />
            </div>

            <select
              value={status}
              aria-label="Filter by status"
              onChange={(event) =>
                setStatus(
                  event.target.value as ProductStatusFilter,
                )
              }
              className={inputClass}
            >
              <option value="all">All Status</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={category}
              aria-label="Filter by category"
              onChange={(event) =>
                setCategory(event.target.value)
              }
              className={inputClass}
            >
              <option value="all">All Categories</option>

              {categories.map((item) => (
                <option
                  key={item._id}
                  value={item._id}
                >
                  {item.name}
                </option>
              ))}
            </select>

            <select
              value={stock}
              aria-label="Filter by stock"
              onChange={(event) =>
                setStock(
                  event.target.value as ProductStockFilter,
                )
              }
              className={inputClass}
            >
              <option value="all">All Stock</option>
              <option value="in-stock">In Stock</option>
              <option value="low-stock">Low Stock</option>
              <option value="out-of-stock">
                Out of Stock
              </option>
            </select>

            <select
              value={sort}
              aria-label="Sort products"
              onChange={(event) =>
                setSort(event.target.value as ProductSort)
              }
              className={inputClass}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
              <option value="price-asc">
                Price: Low to High
              </option>
              <option value="price-desc">
                Price: High to Low
              </option>
              <option value="stock-asc">
                Stock: Low to High
              </option>
              <option value="stock-desc">
                Stock: High to Low
              </option>
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <LoaderCircle
              size={32}
              className="animate-spin text-slate-600"
            />

            <p className="text-sm text-slate-500">
              Loading products...
            </p>
          </div>
        ) : error ? (
          <div className="py-16 text-center">
            <p className="text-sm text-slate-500">
              Please refresh to load the latest products.
            </p>

            <button
              type="button"
              onClick={() => void loadProducts()}
              className="mt-4 rounded-xl bg-slate-900 px-5 py-3 text-sm text-white"
            >
              Try Again
            </button>
          </div>
        ) : (
          <ProductTable
            products={filteredProducts}
            deletingId={deletingId}
            onEdit={(product) => navigate(`/products/${product._id}/edit`)}
            onDelete={setSelectedProduct}
          />
        )}
      </section>

      {selectedProduct && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="inline-flex rounded-xl bg-red-50 p-4 text-red-600">
              <Trash2 size={28} />
            </div>

            <h2
              id="delete-title"
              className="mt-4 text-xl font-bold text-slate-900"
            >
              Delete Product?
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Are you sure you want to delete{' '}
              <strong>{selectedProduct.name}</strong>?
              This may remove the product from customer
              listings.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => setSelectedProduct(null)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deletingId !== null}
                onClick={() => void handleDelete()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingId ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                    Deleting...
                  </>
                ) : (
                  'Delete Product'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}