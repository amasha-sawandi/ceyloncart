import { useState, useRef } from 'react'
import type { FormEvent } from 'react'

import { LockKeyhole, Eye, EyeOff } from 'lucide-react'
import axios from 'axios'

import profileService from '../../services/profileService'
import { useAuthStore } from '../../store/authStore'

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const lock = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (lock.current) return

    setError('')
    setSuccess('')

    const encoder = new TextEncoder()

    if (
      !currentPassword ||
      newPassword.length < 8 ||
      encoder.encode(currentPassword).length > 72 ||
      encoder.encode(newPassword).length > 72
    ) {
      setError('New password must contain at least 8 characters and at most 72 bytes.')
      return
    }

    if (currentPassword === newPassword) {
      setError('New password must be different.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    const token = useAuthStore.getState().token

    if (!token) return

    lock.current = true
    setSaving(true)

    try {
      const response = await profileService.changePassword({
        currentPassword,
        newPassword,
      })

      if (!response.success) {
        throw new Error(response.message || 'Password change failed.')
      }

      if (useAuthStore.getState().token !== token) return

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setShowPassword(false)

      setSuccess(
        response.message || 'Password changed successfully.'
      )

    } catch (error) {
      if (useAuthStore.getState().token !== token) return

      setError(
        axios.isAxiosError(error)
          ? error.response?.data?.message || 'Unable to change password.'
          : error instanceof Error
            ? error.message
            : 'Unable to change password.'
      )
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  const fields = [
    {
      label: 'Current Password',
      value: currentPassword,
      setter: setCurrentPassword,
      autoComplete: 'current-password',
    },
    {
      label: 'New Password',
      value: newPassword,
      setter: setNewPassword,
      autoComplete: 'new-password',
    },
    {
      label: 'Confirm New Password',
      value: confirmPassword,
      setter: setConfirmPassword,
      autoComplete: 'new-password',
    },
  ]

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >

      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <LockKeyhole size={22} />
          Change Password
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Keep your administrator account secure.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {fields.map((field) => (
        <label
          key={field.label}
          className="block text-sm font-medium"
        >
          {field.label}

          <input
            type={showPassword ? 'text' : 'password'}
            value={field.value}
            required
            maxLength={72}
            disabled={saving}
            autoComplete={field.autoComplete}
            onChange={(event) => field.setter(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-500"
          />
        </label>
      ))}

      <button
        type="button"
        onClick={() => setShowPassword((value) => !value)}
        className="flex items-center gap-2 text-sm font-medium text-slate-600"
      >
        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}

        {showPassword ? 'Hide Passwords' : 'Show Passwords'}
      </button>

      <div className="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600">
        Use a unique, strong password with at least 8 characters.
        The new password must be different from your current password.
      </div>

      <button
        type="submit"
        disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        <LockKeyhole size={18} />

        {saving ? 'Updating...' : 'Update Password'}
      </button>

    </form>
  )
}
