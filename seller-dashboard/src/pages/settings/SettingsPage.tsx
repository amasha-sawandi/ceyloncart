import {
  UserRound,
  ShieldCheck,
  Mail,
  CalendarDays,
  Store,
} from 'lucide-react'

import { useAuthStore } from '../../store/authStore'

import ProfileForm from '../../components/settings/ProfileForm'
import ChangePasswordForm from '../../components/settings/ChangePasswordForm'

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)

  if (!user || !token) return null

  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Not available'

  return (
    <div key={token} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Settings
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your seller account and security preferences.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-slate-800 text-3xl font-bold text-white">
            {user.profileImage ? (
              <img
                src={user.profileImage}
                alt="Seller profile"
                className="h-full w-full object-cover"
              />
            ) : (
              user.name.charAt(0).toUpperCase()
            )}
          </div>

          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-900">
              {user.name}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {user.email}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                Seller Account
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  user.isActive === true
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {user.isActive === true
                  ? 'Active'
                  : user.isActive === false
                    ? 'Inactive'
                    : 'Status unavailable'}
              </span>
            </div>
          </div>

          <Store className="h-10 w-10 text-slate-300" />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <ProfileForm user={user} />

        <ChangePasswordForm />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Account Information
            </h2>

            <p className="text-sm text-slate-500">
              Your registered seller account details.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-4">
            <UserRound size={20} className="mb-3 text-slate-500" />

            <p className="text-xs text-slate-500">
              Account Role
            </p>

            <p className="mt-1 font-semibold capitalize">
              {user.role}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <Mail size={20} className="mb-3 text-slate-500" />

            <p className="text-xs text-slate-500">
              Email Address
            </p>

            <p className="mt-1 break-all text-sm font-semibold">
              {user.email}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <ShieldCheck size={20} className="mb-3 text-slate-500" />

            <p className="text-xs text-slate-500">
              Verification Status
            </p>

            <p className="mt-1 font-semibold">
              {user.isVerified === true
                ? 'Verified'
                : user.isVerified === false
                  ? 'Not Verified'
                  : 'Not available'}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <CalendarDays size={20} className="mb-3 text-slate-500" />

            <p className="text-xs text-slate-500">
              Member Since
            </p>

            <p className="mt-1 font-semibold">
              {joinedDate}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}