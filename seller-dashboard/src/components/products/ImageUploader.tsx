import { useState } from 'react'
import { CloudUpload, X, LoaderCircle } from 'lucide-react'
import axios from 'axios'

import uploadService from '../../services/uploadService'

interface Props {
  images: string[]
  onChange: (images: string[]) => void
  disabled?: boolean
  onUploadingChange: (uploading: boolean) => void
}

export default function ImageUploader({
  images,
  onChange,
  disabled = false,
  onUploadingChange,
}: Props) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  const handleUpload = async (files: File[]) => {
    if (!files.length || uploading || disabled) return

    setError('')

    if (images.length + files.length > 5) {
      setError('Maximum 5 images are allowed.')
      return
    }

    setUploading(true)
    onUploadingChange(true)
    setProgress(0)

    try {
      const response =
        await uploadService.uploadProductImages(
          files,
          setProgress,
        )

      onChange([...images, ...response.imageUrls])
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.message ||
            'Image upload failed.'
          : err instanceof Error
            ? err.message
            : 'Image upload failed.',
      )
    } finally {
      setUploading(false)
      onUploadingChange(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-800">
          Product Images
        </h3>

        <span className="text-sm text-slate-500">
          {images.length}/5 images
        </span>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {images.map((image, index) => (
            <div
              key={`${image}-${index}`}
              className="relative overflow-hidden rounded-xl border border-slate-200"
            >
              <img
                src={image}
                alt={`Product image ${index + 1}`}
                className="aspect-square w-full object-cover"
              />

              {index === 0 && (
                <span className="absolute bottom-2 left-2 rounded-md bg-slate-900 px-2 py-1 text-xs text-white">
                  Main Image
                </span>
              )}

              <button
                type="button"
                disabled={disabled || uploading}
                aria-label={`Remove image ${index + 1}`}
                onClick={() =>
                  onChange(
                    images.filter((_, i) => i !== index),
                  )
                }
                className="absolute right-2 top-2 rounded-full bg-red-600 p-1.5 text-white disabled:opacity-50"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {images.length < 5 && (
        <label
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-10 text-center ${
            disabled || uploading
              ? 'cursor-not-allowed opacity-60'
              : 'cursor-pointer hover:bg-slate-100'
          }`}
        >
          {uploading ? (
            <LoaderCircle
              size={36}
              className="animate-spin text-slate-500"
            />
          ) : (
            <CloudUpload
              size={40}
              className="text-slate-400"
            />
          )}

          <p className="mt-4 font-semibold text-slate-700">
            {uploading
              ? `Uploading images... ${progress}%`
              : 'Click to upload product images'}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            JPG, PNG, WebP — Maximum 5 MB per image
          </p>

          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled || uploading}
            className="hidden"
            onChange={(event) => {
              const files = Array.from(
                event.target.files || [],
              )

              event.target.value = ''
              void handleUpload(files)
            }}
          />
        </label>
      )}

      {uploading && (
        <div className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-slate-900 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}