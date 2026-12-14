import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Store,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
  Package,
  ChartNoAxesCombined,
  ShoppingBag,
} from 'lucide-react'

import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] =
    useState(false)

  const [formError, setFormError] =
    useState('')

  const {
    login,
    isLoading,
    isAuthenticated,
    error,
    clearError,
  } = useAuthStore()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    setFormError('')
    clearError()

    if (!email.trim() || !password) {
      setFormError(
        'Please enter your email and password.',
      )
      return
    }

    await login({
      email: email.trim().toLowerCase(),
      password,
    })
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">

      {/* Left Branding Section */}

      <section className="hidden lg:flex flex-col justify-between bg-brand-dark text-white p-14">

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-brand-gold/15 p-3 text-brand-gold">
            <Store size={28} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-brand-gold">
              CeylonCart
            </h1>

            <p className="text-sm text-slate-400">
              Seller Center
            </p>
          </div>
        </div>

        <div className="max-w-xl">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm">
            <ShieldCheck size={17} />
            Seller Portal
          </div>

          <h2 className="text-5xl font-bold leading-tight">
            Grow your business with CeylonCart.
          </h2>

          <p className="mt-6 text-lg leading-relaxed text-slate-300">
            Manage your products, track orders,
            monitor sales and connect with
            customers from one powerful dashboard.
          </p>

          <div className="mt-12 grid gap-5">

            {[
              {
                icon: Package,
                title: 'Product Management',
                description:
                  'Manage products and inventory.',
              },
              {
                icon: ShoppingBag,
                title: 'Order Management',
                description:
                  'Process and track customer orders.',
              },
              {
                icon: ChartNoAxesCombined,
                title: 'Business Analytics',
                description:
                  'Monitor your business performance.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-4"
              >
                <div className="rounded-xl bg-brand-gold/15 p-4 text-brand-gold">
                  <item.icon size={24} />
                </div>

                <div>
                  <h3 className="font-semibold">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-sm text-slate-400">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}

          </div>
        </div>

        <p className="text-sm text-slate-400">
          © {new Date().getFullYear()} CeylonCart.
          All rights reserved.
        </p>

      </section>

      {/* Login Section */}

      <section className="flex items-center justify-center p-6 sm:p-12">

        <div className="w-full max-w-md">

          <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-dark text-brand-gold">
            <Store size={30} />
          </div>

          <p className="mb-2 text-sm font-semibold text-slate-500">
            CEYLONCART SELLER CENTER
          </p>

          <h2 className="text-4xl font-bold text-slate-900">
            Welcome back
          </h2>

          <p className="mt-3 text-slate-500">
            Sign in to manage your store.
          </p>

          {(formError || error) && (
            <div
              role="alert"
              className="mt-6 flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle
                size={20}
                className="shrink-0"
              />

              {formError || error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6"
          >

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email Address
              </label>

              <div className="relative">
                <Mail
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setFormError('')
                    clearError()
                  }}
                  placeholder="seller@example.com"
                  autoComplete="email"
                  required
                  disabled={isLoading}
                  className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-light"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="password"
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setFormError('')
                    clearError()
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-12 outline-none focus:border-brand-gold focus:ring-2 focus:ring-brand-light"
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-brand-dark py-4 font-semibold text-white transition hover:bg-brand-dark/90 disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />

                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={20} />
                </>
              )}
            </button>

          </form>

          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <ShieldCheck size={18} />

            Authorized sellers only
          </div>

        </div>

      </section>

    </div>
  )
}