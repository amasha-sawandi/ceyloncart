import {
  ShieldCheck,
  UserRound,
  CalendarDays,
  Mail,
} from 'lucide-react'

import { useAuthStore } from '../../store/authStore'

import ProfileForm from '../../components/settings/ProfileForm'
import ChangePasswordForm from '../../components/settings/ChangePasswordForm'

export default function SettingsPage() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)

  if (!user || !token) return null

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(
        'en-GB',
        { timeZone: 'Asia/Colombo' }
      )
    : 'Unavailable'

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Account Settings
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your administrator profile and security.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-center gap-5">

          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-900 text-white">

            <UserRound size={36} />

          </div>

          <div>
            <h2 className="text-xl font-bold">
              {user.name}
            </h2>

            <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-500">
              <Mail size={16} />
              {user.email}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">

              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                Administrator
              </span>

              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                user.isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-red-50 text-red-700'
              }`}>
                {user.isActive ? 'Active' : 'Inactive'}
              </span>

            </div>

          </div>

        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">

          <div className="flex items-center gap-3">

            <ShieldCheck size={24} className="text-slate-500" />

            <div>
              <p className="text-xs text-slate-500">
                Account Verification
              </p>

              <p className="mt-1 text-sm font-semibold">
                {user.isVerified ? 'Verified' : 'Not Verified'}
              </p>
            </div>

          </div>

          <div className="flex items-center gap-3">

            <CalendarDays size={24} className="text-slate-500" />

            <div>
              <p className="text-xs text-slate-500">
                Member Since
              </p>

              <p className="mt-1 text-sm font-semibold">
                {memberSince}
              </p>
            </div>

          </div>

        </div>

      </div>

      <div key={token} className="grid items-start gap-6 xl:grid-cols-2">

        <ProfileForm />

        <ChangePasswordForm />

      </div>

    </div>
  )
}
