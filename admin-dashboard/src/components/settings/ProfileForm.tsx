import { useState, useRef } from 'react'
import type { FormEvent } from 'react'

import { UserRound, Save } from 'lucide-react'
import axios from 'axios'

import profileService from '../../services/profileService'
import { useAuthStore } from '../../store/authStore'

export default function ProfileForm() {
  const user = useAuthStore((state) => state.user)

  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const lock = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (lock.current) return

    setError('')
    setSuccess('')

    const normalizedPhone = phone.replace(/[\s-]/g, '')

    if (name.trim().length < 2 || name.trim().length > 100) {
      setError('Please enter a valid name.')
      return
    }

    if (!/^(?:\+94|0)7\d{8}$/.test(normalizedPhone)) {
      setError('Please enter a valid Sri Lankan mobile number.')
      return
    }

    const token = useAuthStore.getState().token

    if (!token) return

    lock.current = true
    setSaving(true)

    try {
      const response = await profileService.updateProfile({
        name: name.trim(),
        phone: normalizedPhone,
      })

      if (!response.success || !response.user) {
        throw new Error(response.message || 'Profile update failed.')
      }

      if (useAuthStore.getState().token !== token) return

      useAuthStore.setState({
        user: response.user,
      })

      setName(response.user.name)
      setPhone(response.user.phone ?? '')

      setSuccess(
        response.message || 'Profile updated successfully.'
      )

    } catch (error) {
      if (useAuthStore.getState().token !== token) return

      setError(
        axios.isAxiosError(error)
          ? error.response?.data?.message || 'Unable to update profile.'
          : error instanceof Error
            ? error.message
            : 'Unable to update profile.'
      )
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-500'

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <UserRound size={22} />
          Personal Information
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Manage your administrator profile information.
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

      <label className="block text-sm font-medium">
        Full Name

        <input
          value={name}
          maxLength={100}
          required
          disabled={saving}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
        />
      </label>

      <label className="block text-sm font-medium">
        Email Address

        <input
          value={user?.email ?? ''}
          readOnly
          className={`${inputClass} bg-slate-100 text-slate-500`}
        />

        <span className="mt-1 block text-xs text-slate-400">
          Email address cannot be changed here.
        </span>
      </label>

      <label className="block text-sm font-medium">
        Phone Number

        <input
          type="tel"
          value={phone}
          required
          maxLength={20}
          disabled={saving}
          placeholder="0771234567"
          onChange={(event) => setPhone(event.target.value)}
          className={inputClass}
        />
      </label>

      <button
        type="submit"
        disabled={saving}
        className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
      >
        <Save size={18} />
        {saving ? 'Saving...' : 'Save Changes'}
      </button>

    </form>
  )
}
