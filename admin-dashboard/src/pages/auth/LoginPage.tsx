import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Navigate,
  useNavigate,
} from 'react-router-dom'

import {
  ShieldCheck,
  ShoppingBag,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  LayoutDashboard,
  Users,
  PackageCheck,
  Wallet,
} from 'lucide-react'

import { useAuthStore } from '../../store/authStore'

export default function LoginPage() {
  const navigate = useNavigate()

  const {
    login,
    isAuthenticated,
    isLoading,
    error,
    clearError,
  } = useAuthStore()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [validationError, setValidationError] =
    useState('')

  const features = [
    {
      icon: LayoutDashboard,
      title: 'Platform Analytics',
      description: 'Monitor marketplace performance',
    },
    {
      icon: Users,
      title: 'User Management',
      description: 'Manage customers and sellers',
    },
    {
      icon: PackageCheck,
      title: 'Product Moderation',
      description: 'Maintain marketplace quality',
    },
    {
      icon: Wallet,
      title: 'Payment Management',
      description: 'Monitor transactions and refunds',
    },
  ]

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    if (isLoading) return

    clearError()
    setValidationError('')

    if (!email.trim() || !password) {
      setValidationError(
        'Please enter your email and password.'
      )
      return
    }

    const success = await login({
      email: email.trim(),
      password,
    })

    if (success) {
      navigate('/dashboard', {
        replace: true,
      })
    }
  }

  if (isAuthenticated) {
    return (
      <Navigate
        to="/dashboard"
        replace
      />
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">

      {/* Left Branding Section */}

      <section className="relative hidden overflow-hidden bg-brand-dark p-12 text-white lg:flex lg:flex-col lg:justify-between">

        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-gold/15 blur-3xl" />

        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-brand-gold/10 blur-3xl" />

        <div className="relative flex items-center gap-3">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold text-brand-dark">
            <ShoppingBag size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-brand-gold tracking-tight">
              CeylonCart
            </h1>

            <p className="text-xs tracking-widest text-slate-400">
              ADMIN PORTAL
            </p>
          </div>

        </div>

        <div className="relative my-12">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300">
            <ShieldCheck size={16} />
            Administration Center
          </div>

          <h2 className="max-w-xl text-4xl font-bold leading-tight xl:text-5xl">
            Manage your entire marketplace.
          </h2>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-400">
            A centralized administration platform to
            manage users, products, orders, payments
            and marketplace operations.
          </p>

          <div className="mt-10 grid grid-cols-2 gap-4">

            {features.map((feature) => {
              const Icon = feature.icon

              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                >
                  <Icon
                    size={24}
                    className="mb-4 text-brand-gold"
                  />

                  <h3 className="text-sm font-semibold">
                    {feature.title}
                  </h3>

                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {feature.description}
                  </p>
                </div>
              )
            })}

          </div>

        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} CeylonCart.
          All rights reserved.
        </p>

      </section>

      {/* Right Login Section */}

      <section className="flex min-h-screen items-center justify-center px-6 py-12">

        <div className="w-full max-w-md">

          <div className="mb-8 flex items-center gap-3 lg:hidden">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-dark text-brand-gold">
              <ShoppingBag size={24} />
            </div>

            <div>
              <h2 className="text-xl font-bold">
                CeylonCart
              </h2>

              <p className="text-xs text-slate-500">
                Admin Portal
              </p>
            </div>

          </div>

          <div className="mb-8">

            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand-dark">
              <ShieldCheck size={30} />
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Admin Sign In
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Enter your administrator credentials
              to access the CeylonCart dashboard.
            </p>

          </div>

          {(error || validationError) && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <span>
                {validationError || error}
              </span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Email */}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email Address
              </label>

              <div className="relative">

                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clearError()
                    setValidationError('')
                  }}
                  placeholder="Enter your admin email"
                  autoComplete="username"
                  disabled={isLoading}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-brand-gold focus:ring-4 focus:ring-brand-light disabled:opacity-60"
                />

              </div>
            </div>

            {/* Password */}

            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="relative">

                <LockKeyhole
                  size={19}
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
                    clearError()
                    setValidationError('')
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  disabled={isLoading}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white py-3.5 pl-12 pr-12 text-sm outline-none transition focus:border-brand-gold focus:ring-4 focus:ring-brand-light disabled:opacity-60"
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
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

            </div>

            {/* Submit Button */}

            <button
              type="submit"
              disabled={isLoading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-brand-dark px-5 py-4 text-sm font-semibold text-white transition hover:bg-brand-dark/90 disabled:opacity-60"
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
                  Sign In to Dashboard
                  <ArrowRight size={19} />
                </>
              )}

            </button>

          </form>

          {/* Security Notice */}

          <div className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-100 p-4">

            <ShieldCheck
              size={21}
              className="mt-0.5 shrink-0 text-slate-600"
            />

            <div>

              <p className="text-xs font-semibold text-slate-700">
                Restricted Access
              </p>

              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                This portal is exclusively for authorized
                CeylonCart administrators.
                Customer and seller accounts are not permitted.
              </p>

            </div>

          </div>

          <p className="mt-8 text-center text-xs text-slate-400">
            CeylonCart Administration Portal
          </p>

        </div>

      </section>

    </div>
  )
}
