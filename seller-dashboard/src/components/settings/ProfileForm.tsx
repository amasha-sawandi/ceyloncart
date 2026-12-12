import { useRef, useState } from 'react'
import type { FormEvent } from 'react'

import {
  UserRound,
  Save,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import axios from 'axios'

import profileService from '../../services/profileService'
import { useAuthStore } from '../../store/authStore'

import type { Seller } from '../../types/auth'

interface ProfileFormProps {
  user: Seller
}

export default function ProfileForm({
  user,
}: ProfileFormProps) {
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone || '')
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

    const cleanName = name.trim()
    const cleanPhone = phone.replace(/[\s-]/g, '')

    if (cleanName.length < 2 || cleanName.length > 100) {
      setError('Please enter a valid name.')
      return
    }

    if (!/^(?:\+94|0)7\d{8}$/.test(cleanPhone)) {
      setError('Please enter a valid Sri Lankan mobile number.')
      return
    }

    if (
      cleanName === user.name &&
      cleanPhone === (user.phone || '')
    ) {
      setError('No changes to save.')
      return
    }

    const token = useAuthStore.getState().token

    if (!token) return

    savingLock.current = true
    setIsSaving(true)

    try {
      const response = await profileService.updateProfile({
        name: cleanName,
        phone: cleanPhone,
      })

      if (useAuthStore.getState().token !== token) return

      if (
        !response.success ||
        response.user?.role !== 'seller' ||
        response.user.id !== user.id
      ) {
        throw new Error(
          response.message || 'Unable to update profile.',
        )
      }

      useAuthStore.setState({
        user: response.user,
      })

      setName(response.user.name)
      setPhone(response.user.phone || '')
      setSuccess('Profile updated successfully.')
    } catch (err) {
      if (useAuthStore.getState().token !== token) return

      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            'Unable to update profile.'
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
    'w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-slate-500 disabled:bg-slate-100'

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-slate-100 p-3">
          <UserRound className="h-5 w-5 text-slate-700" />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Personal Information
          </h2>

          <p className="text-sm text-slate-500">
            Manage your seller profile.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Full Name
          </label>

          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            disabled={isSaving}
            required
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Email Address
          </label>

          <input
            className={inputClass}
            value={user.email}
            disabled
          />

          <p className="mt-1 text-xs text-slate-500">
            Email address cannot be changed here.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Phone Number
          </label>

          <input
            type="tel"
            className={inputClass}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0771234567"
            disabled={isSaving}
            required
          />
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
            <Save size={18} />
          )}

          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </section>
  )
}