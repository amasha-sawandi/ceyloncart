import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'

import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Package,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import ProductStatsCards from '../../components/products/ProductStatsCards'
import ProductTable from '../../components/products/ProductTable'
import ProductStatusBadge from '../../components/products/ProductStatusBadge'

import productService from '../../services/productService'
import { useAuthStore } from '../../store/authStore'

import type {
  Product,
  ProductStats,
  ProductStatus,
} from '../../types/product'

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ||
      'Unable to connect to the server.'
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

function formatPrice(value: number) {
  return `Rs. ${value.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function ProductsContent({ token }: { token: string | null }) {
  const [products, setProducts] = useState<Product[]>([])
  const [stats, setStats] = useState<ProductStats | null>(null)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<ProductStatus | 'all'>('all')
  const [category, setCategory] = useState('all')

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [refreshKey, setRefreshKey] = useState(0)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const mutationLock = useRef(false)

  useEffect(() => {
    let active = true

    async function loadProducts() {
      setIsLoading(true)
      setError('')

      try {
        const response = await productService.getProducts()

        if (!active) return

        if (!response.success) {
          throw new Error(response.message || 'Unable to load products.')
        }

        setProducts(response.products)
        setStats(response.statistics)
      } catch (error) {
        if (!active) return

        setProducts([])
        setStats(null)
        setError(getErrorMessage(error))
      } finally {
        if (active) setIsLoading(false)
      }
    }

    if (token) void loadProducts()

    return () => {
      active = false
    }
  }, [token, refreshKey])

  const categories = useMemo(() => {
    const result = new Map<string, string>()

    products.forEach((product) => {
      if (product.category) {
        result.set(product.category._id, product.category.name)
      }
    })

    return Array.from(result.entries()).sort(
      (a, b) => a[1].localeCompare(b[1])
    )
  }, [products])

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    return products.filter((product) => {
      const searchable = [
        product.name,
        product.sku,
        product.brand,
        product.seller?.name,
        product.seller?.email,
        product.category?.name,
      ].filter(Boolean).join(' ').toLowerCase()

      return (
        (!query || searchable.includes(query)) &&
        (status === 'all' || product.status === status) &&
        (category === 'all' || product.category?._id === category)
      )
    })
  }, [products, search, status, category])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / limit)
  )

  const currentPage = Math.min(page, totalPages)

  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * limit,
    currentPage * limit
  )

  const selectedProduct = products.find(
    (product) => product._id === selectedId
  )

  function resetFilters() {
    setSearch('')
    setStatus('all')
    setCategory('all')
    setPage(1)
    setLimit(10)
  }

  async function handleStatusChange(
    product: Product,
    nextStatus: 'approved' | 'rejected'
  ) {
    if (
      mutationLock.current ||
      isLoading ||
      !token ||
      useAuthStore.getState().token !== token
    ) return

    const action = nextStatus === 'approved'
      ? 'approve'
      : 'reject'

    if (!window.confirm(`Are you sure you want to ${action} "${product.name}"?`)) {
      return
    }

    mutationLock.current = true
    setUpdatingId(product._id)
    setError('')
    setSuccess('')

    try {
      const response = await productService.updateProductStatus(
        product._id,
        nextStatus
      )

      if (useAuthStore.getState().token !== token) return

      if (!response.success) {
        throw new Error(response.message || 'Status update failed.')
      }

      setProducts((previous) =>
        previous.map((item) =>
          item._id === product._id
            ? {
                ...item,
                status: response.product.status,
                isFeatured: response.product.isFeatured,
                updatedAt: response.product.updatedAt,
              }
            : item
        )
      )

      setSuccess(response.message || `Product ${nextStatus} successfully.`)
      setRefreshKey((previous) => previous + 1)

    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getErrorMessage(error))
      }
    } finally {
      mutationLock.current = false

      if (useAuthStore.getState().token === token) {
        setUpdatingId(null)
      }
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Product Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review and moderate marketplace products.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading || updatingId !== null}
          onClick={() => setRefreshKey((previous) => previous + 1)}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
        >
          <RefreshCw size={17} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <ProductStatsCards stats={stats} isLoading={isLoading} />

      {error && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} className="shrink-0" />
          <span className="flex-1">{error}</span>
          <button type="button" aria-label="Dismiss error" onClick={() => setError('')}>
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={20} className="shrink-0" />
          <span className="flex-1">{success}</span>
          <button type="button" aria-label="Dismiss message" onClick={() => setSuccess('')}>
            <X size={18} />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-slate-900">
          Search & Filter Products
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">

          <div className="relative">
            <Search size={18} className="absolute left-3 top-3.5 text-slate-400" />

            <input
              type="search"
              aria-label="Search products"
              placeholder="Product, SKU or seller..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-slate-500"
            />
          </div>

          <select
            aria-label="Filter product status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ProductStatus | 'all')
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            aria-label="Filter product category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Categories</option>

            {categories.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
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

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">
          All Products
        </h2>

        <span className="text-sm text-slate-500">
          {filteredProducts.length} products found
        </span>
      </div>

      <ProductTable
        products={visibleProducts}
        isLoading={isLoading}
        updatingId={updatingId}
        onView={(product) => setSelectedId(product._id)}
        onStatusChange={handleStatusChange}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">

        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500">
            Rows per page:
          </span>

          <select
            aria-label="Rows per page"
            value={limit}
            onChange={(event) => {
              setLimit(Number(event.target.value))
              setPage(1)
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="flex items-center gap-3">

          <button
            type="button"
            aria-label="Previous page"
            disabled={currentPage <= 1 || isLoading}
            onClick={() => setPage(currentPage - 1)}
            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
          >
            <ChevronLeft size={18} />
          </button>

          <span className="text-sm text-slate-600">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            aria-label="Next page"
            disabled={currentPage >= totalPages || isLoading}
            onClick={() => setPage(currentPage + 1)}
            className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
          >
            <ChevronRight size={18} />
          </button>

        </div>
      </div>

      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Product details"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Product Details
              </h2>

              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelectedId(null)}
              >
                <X size={22} />
              </button>
            </div>

            {selectedProduct.images?.length > 0 ? (
              <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {selectedProduct.images.map((image, index) => (
                  <img
                    key={`${image}-${index}`}
                    src={image}
                    alt={`${selectedProduct.name} ${index + 1}`}
                    className="aspect-square w-full rounded-xl bg-slate-50 object-contain"
                  />
                ))}
              </div>
            ) : (
              <div className="mb-5 flex h-40 items-center justify-center rounded-xl bg-slate-100">
                <Package size={48} className="text-slate-400" />
              </div>
            )}

            <h3 className="text-xl font-bold text-slate-900">
              {selectedProduct.name}
            </h3>

            <div className="my-3">
              <ProductStatusBadge status={selectedProduct.status} />
            </div>

            <p className="mb-5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">
              {selectedProduct.description}
            </p>

            <div className="space-y-4 rounded-xl bg-slate-50 p-4 text-sm">

              {[
                ['SKU', selectedProduct.sku],
                ['Seller', selectedProduct.seller?.name || 'Unavailable'],
                ['Seller Email', selectedProduct.seller?.email || '—'],
                ['Category', selectedProduct.category?.name || 'Unavailable'],
                ['Brand', selectedProduct.brand || '—'],
                ['Regular Price', formatPrice(selectedProduct.price)],
                ['Selling Price', formatPrice(selectedProduct.discountPrice ?? selectedProduct.price)],
                ['Stock', String(selectedProduct.stock)],
                ['Rating', `${selectedProduct.rating}/5`],
                ['Reviews', String(selectedProduct.numReviews)],
                ['Featured', selectedProduct.isFeatured ? 'Yes' : 'No'],
                ['Created', new Date(selectedProduct.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <span className="shrink-0 text-slate-500">{label}</span>
                  <span className="break-all text-right font-medium text-slate-900">{value}</span>
                </div>
              ))}

            </div>

            <div className="mt-6 flex flex-wrap gap-3">

              {selectedProduct.status !== 'approved' && (
                <button
                  type="button"
                  disabled={updatingId !== null || isLoading}
                  onClick={() => handleStatusChange(selectedProduct, 'approved')}
                  className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Approve Product
                </button>
              )}

              {selectedProduct.status !== 'rejected' && (
                <button
                  type="button"
                  disabled={updatingId !== null || isLoading}
                  onClick={() => handleStatusChange(selectedProduct, 'rejected')}
                  className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  Reject Product
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="flex-1 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white"
              >
                Close
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  )
}

export default function ProductsPage() {
  const token = useAuthStore((state) => state.token)

  return (
    <ProductsContent
      key={token ?? 'no-session'}
      token={token}
    />
  )
}
