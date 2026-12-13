import { useEffect, useMemo, useRef, useState } from 'react'
import axios from 'axios'

import {
  Plus,
  RefreshCw,
  Search,
  X,
  Layers,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import CategoryStatsCards from '../../components/categories/CategoryStatsCards'
import CategoryTable from '../../components/categories/CategoryTable'
import CategoryForm from '../../components/categories/CategoryForm'
import CategoryStatusBadge from '../../components/categories/CategoryStatusBadge'

import categoryService from '../../services/categoryService'
import { useAuthStore } from '../../store/authStore'

import type {
  Category,
  CategoryRequest,
  CategoryStats,
} from '../../types/category'

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ||
      'Unable to connect to the server.'
  }

  return error instanceof Error
    ? error.message
    : 'Something went wrong.'
}

function CategoriesContent({ token }: { token: string | null }) {
  const [categories, setCategories] = useState<Category[]>([])

  const [search, setSearch] = useState('')
  const [type, setType] = useState('all')

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  const [refreshKey, setRefreshKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const mutationLock = useRef(false)

  useEffect(() => {
    let active = true

    async function loadCategories() {
      setIsLoading(true)
      setError('')

      try {
        const response = await categoryService.getCategories()

        if (!active) return

        if (!response.success) {
          throw new Error(response.message || 'Unable to load categories.')
        }

        setCategories(response.categories)
        setHasLoaded(true)
      } catch (error) {
        if (!active) return

        setCategories([])
        setHasLoaded(false)
        setError(getErrorMessage(error))
      } finally {
        if (active) setIsLoading(false)
      }
    }

    if (token) void loadCategories()

    return () => {
      active = false
    }
  }, [token, refreshKey])

  const stats: CategoryStats | null = useMemo(() => {
    if (!hasLoaded) return null

    return {
      total: categories.length,
      mainCategories: categories.filter(
        (category) => !category.parentCategory
      ).length,
      subcategories: categories.filter(
        (category) => !!category.parentCategory
      ).length,
      withImages: categories.filter(
        (category) => !!category.image
      ).length,
    }
  }, [categories, hasLoaded])

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase()

    return categories.filter((category) => {
      const parentName =
        typeof category.parentCategory === 'object'
          ? category.parentCategory?.name
          : categories.find(
              (item) => item._id === category.parentCategory
            )?.name

      const searchable = [
        category.name,
        category.slug,
        category.description,
        parentName,
      ].filter(Boolean).join(' ').toLowerCase()

      const matchesType =
        type === 'all' ||
        (type === 'main' && !category.parentCategory) ||
        (type === 'sub' && !!category.parentCategory)

      return (!query || searchable.includes(query)) && matchesType
    })
  }, [categories, search, type])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / limit)
  )

  const currentPage = Math.min(page, totalPages)

  const visibleCategories = filteredCategories.slice(
    (currentPage - 1) * limit,
    currentPage * limit
  )

  const selectedCategory = categories.find(
    (category) => category._id === selectedId
  )

  function resetFilters() {
    setSearch('')
    setType('all')
    setPage(1)
    setLimit(10)
  }

  function openCreateForm() {
    setEditingCategory(null)
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  function openEditForm(category: Category) {
    setEditingCategory(category)
    setError('')
    setSuccess('')
    setFormOpen(true)
  }

  function closeForm() {
    if (mutationLock.current) return

    setFormOpen(false)
    setEditingCategory(null)
    setError('')
  }

  async function handleSave(data: CategoryRequest) {
    if (
      mutationLock.current ||
      !token ||
      useAuthStore.getState().token !== token
    ) return

    mutationLock.current = true
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = editingCategory
        ? await categoryService.updateCategory(
            editingCategory._id,
            {
              name: data.name,
              description: data.description,
              image: data.image,
            }
          )
        : await categoryService.createCategory(data)

      if (useAuthStore.getState().token !== token) return

      if (!response.success) {
        throw new Error(response.message || 'Unable to save category.')
      }

      setSuccess(response.message || 'Category saved successfully.')
      setFormOpen(false)
      setEditingCategory(null)
      setPage(1)
      setRefreshKey((previous) => previous + 1)
    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getErrorMessage(error))
      }
    } finally {
      mutationLock.current = false

      if (useAuthStore.getState().token === token) {
        setIsSaving(false)
      }
    }
  }

  async function handleDelete(category: Category) {
    if (
      mutationLock.current ||
      isLoading ||
      !token ||
      useAuthStore.getState().token !== token
    ) return

    if (!window.confirm(
      `Delete "${category.name}"? Products linked to this category may become unavailable to customers. Deleted categories cannot currently be restored from this dashboard.`
    )) return

    mutationLock.current = true
    setIsSaving(true)
    setError('')
    setSuccess('')

    try {
      const response = await categoryService.deleteCategory(category._id)

      if (useAuthStore.getState().token !== token) return

      if (!response.success) {
        throw new Error(response.message || 'Unable to delete category.')
      }

      setCategories((previous) =>
        previous.filter((item) => item._id !== category._id)
      )

      setSuccess(response.message)
      setSelectedId(null)
      setRefreshKey((previous) => previous + 1)
    } catch (error) {
      if (useAuthStore.getState().token === token) {
        setError(getErrorMessage(error))
      }
    } finally {
      mutationLock.current = false

      if (useAuthStore.getState().token === token) {
        setIsSaving(false)
      }
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Category Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Organize marketplace categories and subcategories.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            disabled={isLoading || isSaving}
            onClick={() => setRefreshKey((previous) => previous + 1)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-50"
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            type="button"
            disabled={isSaving || isLoading || !hasLoaded}
            onClick={openCreateForm}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
          >
            <Plus size={19} />
            Add Category
          </button>

        </div>
      </div>

      <CategoryStatsCards stats={stats} isLoading={isLoading} />

      {error && !formOpen && (
        <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} className="shrink-0" />

          <span className="flex-1">{error}</span>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError('')}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={20} className="shrink-0" />

          <span className="flex-1">{success}</span>

          <button
            type="button"
            aria-label="Dismiss success"
            onClick={() => setSuccess('')}
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

        <h2 className="mb-4 font-semibold text-slate-900">
          Search & Filter Categories
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <div className="relative">
            <Search size={18} className="absolute left-3 top-3.5 text-slate-400" />

            <input
              type="search"
              aria-label="Search categories"
              placeholder="Search categories..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-3 text-sm outline-none focus:border-slate-500"
            />
          </div>

          <select
            aria-label="Category type"
            value={type}
            onChange={(event) => {
              setType(event.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
          >
            <option value="all">All Categories</option>
            <option value="main">Main Categories</option>
            <option value="sub">Subcategories</option>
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
          All Categories
        </h2>

        <span className="text-sm text-slate-500">
          {filteredCategories.length} categories found
        </span>
      </div>

      <CategoryTable
        categories={visibleCategories}
        allCategories={categories}
        isLoading={isLoading}
        busy={isSaving}
        onView={(category) => setSelectedId(category._id)}
        onEdit={openEditForm}
        onDelete={handleDelete}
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

      {formOpen && (
        <>
          <CategoryForm
            key={editingCategory?._id ?? 'create'}
            category={editingCategory}
            categories={categories}
            isSaving={isSaving}
            onClose={closeForm}
            onSubmit={handleSave}
          />

          {error && (
            <div
              role="alert"
              className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-xl"
            >
              <AlertCircle size={20} className="shrink-0" />

              <span className="flex-1">{error}</span>

              <button
                type="button"
                aria-label="Dismiss error"
                onClick={() => setError('')}
              >
                <X size={18} />
              </button>
            </div>
          )}
        </>
      )}

      {selectedCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Category details"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Category Details
              </h2>

              <button
                type="button"
                aria-label="Close details"
                onClick={() => setSelectedId(null)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="mb-5 flex h-44 items-center justify-center overflow-hidden rounded-xl bg-slate-50">
              {selectedCategory.image ? (
                <img
                  src={selectedCategory.image}
                  alt={selectedCategory.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Layers size={48} className="text-slate-400" />
              )}
            </div>

            <h3 className="text-xl font-bold text-slate-900">
              {selectedCategory.name}
            </h3>

            <div className="my-3">
              <CategoryStatusBadge isActive={selectedCategory.isActive} />
            </div>

            <p className="mb-5 whitespace-pre-wrap break-words text-sm text-slate-600">
              {selectedCategory.description || 'No description provided.'}
            </p>

            <div className="space-y-4 rounded-xl bg-slate-50 p-4 text-sm">

              {[
                ['Slug', selectedCategory.slug],
                [
                  'Type',
                  selectedCategory.parentCategory
                    ? 'Subcategory'
                    : 'Main Category',
                ],
                [
                  'Parent',
                  typeof selectedCategory.parentCategory === 'string'
                    ? categories.find(
                        (item) => item._id === selectedCategory.parentCategory
                      )?.name || 'Unavailable'
                    : selectedCategory.parentCategory?.name || 'None',
                ],
                [
                  'Created',
                  new Date(selectedCategory.createdAt).toLocaleString(
                    'en-GB',
                    { timeZone: 'Asia/Colombo' }
                  ),
                ],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <span className="text-slate-500">{label}</span>

                  <span className="break-all text-right font-medium text-slate-900">
                    {value}
                  </span>
                </div>
              ))}

            </div>

            <div className="mt-6">
              <h4 className="mb-3 font-semibold text-slate-900">
                Subcategories
              </h4>

              {categories.filter((item) => {
                const parentId =
                  typeof item.parentCategory === 'string'
                    ? item.parentCategory
                    : item.parentCategory?._id

                return parentId === selectedCategory._id
              }).map((item) => (
                <div
                  key={item._id}
                  className="mb-2 flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"
                >
                  <Layers size={16} />
                  {item.name}
                </div>
              ))}

              {!categories.some((item) => {
                const parentId =
                  typeof item.parentCategory === 'string'
                    ? item.parentCategory
                    : item.parentCategory?._id

                return parentId === selectedCategory._id
              }) && (
                <p className="text-sm text-slate-500">
                  No subcategories.
                </p>
              )}
            </div>

            <div className="mt-6 flex gap-3">

              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setSelectedId(null)
                  openEditForm(selectedCategory)
                }}
                className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                Edit Category
              </button>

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

export default function CategoriesPage() {
  const token = useAuthStore((state) => state.token)

  return (
    <CategoriesContent
      key={token ?? 'no-session'}
      token={token}
    />
  )
}
