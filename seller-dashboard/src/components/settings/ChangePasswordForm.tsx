import { useRef, useState } from 'react'
import type { FormEvent } from 'react'

import {
  LockKeyhole,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import axios from 'axios'

import profileService from '../../services/profileService'
import { useAuthStore } from '../../store/authStore'

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)

  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const savingLock = useRef(false)

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    if (savingLock.current) return

    setError('')
    setSuccess('')

    if (!currentPassword) {
      setError('Enter your current password.')
      return
    }

    if (newPassword.length < 8) {
      setError('New password must contain at least 8 characters.')
      return
    }

    const encoder = new TextEncoder()

    if (
      encoder.encode(currentPassword).length > 72 ||
      encoder.encode(newPassword).length > 72
    ) {
      setError('Password must not exceed 72 bytes.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (currentPassword === newPassword) {
      setError('New password must be different.')
      return
    }

    const token = useAuthStore.getState().token

    if (!token) return

    savingLock.current = true
    setIsSaving(true)

    try {
      const response = await profileService.changePassword({
        currentPassword,
        newPassword,
      })

      if (useAuthStore.getState().token !== token) return

      if (!response.success) {
        throw new Error(
          response.message || 'Unable to change password.',
        )
      }

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPasswords(false)

      setSuccess('Password changed successfully.')
    } catch (err) {
      if (useAuthStore.getState().token !== token) return

      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            'Unable to change password.'
          : err instanceof Error
            ? err.message
            : 'Something went wrong.',
      )
    } finally {
      savingLock.current = false
      setIsSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-500'

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3">
          <LockKeyhole className="h-5 w-5 text-blue-600" />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Change Password
          </h2>

          <p className="text-sm text-slate-500">
            Keep your seller account secure.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Current Password
          </label>

          <input
            type={showPasswords ? 'text' : 'password'}
            className={inputClass}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            disabled={isSaving}
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            New Password
          </label>

          <input
            type={showPasswords ? 'text' : 'password'}
            className={inputClass}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            disabled={isSaving}
            minLength={8}
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Confirm New Password
          </label>

          <input
            type={showPasswords ? 'text' : 'password'}
            className={inputClass}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            disabled={isSaving}
            required
          />
        </div>

        <button
          type="button"
          onClick={() => setShowPasswords(!showPasswords)}
          className="flex items-center gap-2 text-sm text-slate-600"
        >
          {showPasswords ? <EyeOff size={17} /> : <Eye size={17} />}

          {showPasswords ? 'Hide passwords' : 'Show passwords'}
        </button>

        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          Use at least 8 characters and choose a unique password.
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {isSaving ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <LockKeyhole size={18} />
          )}

          {isSaving ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </section>
  )
}