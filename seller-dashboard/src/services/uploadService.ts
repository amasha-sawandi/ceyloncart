
import apiClient from './apiClient'

import type {
  ImageUploadResponse,
} from '../types/product'

const MAX_IMAGES = 5
const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
]

export const uploadService = {
  // Validate images before uploading
  validateImages(files: File[]): void {
    if (files.length === 0) {
      throw new Error(
        'Please select at least one image',
      )
    }

    if (files.length > MAX_IMAGES) {
      throw new Error(
        'You can upload a maximum of 5 images',
      )
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error(
          `${file.name}: Only JPG, PNG and WebP images are allowed`,
        )
      }

      if (file.size === 0) {
        throw new Error(
          `${file.name}: Image file is empty`,
        )
      }

      if (file.size > MAX_FILE_SIZE) {
        throw new Error(
          `${file.name}: Image size must not exceed 5 MB`,
        )
      }
    }
  },

  // Upload product images to Cloudinary
  async uploadProductImages(
    files: File[],
    onProgress?: (progress: number) => void,
  ): Promise<ImageUploadResponse> {
    this.validateImages(files)

    const formData = new FormData()

    files.forEach((file) => {
      formData.append('images', file)
    })

    const response =
      await apiClient.post<ImageUploadResponse>(
        '/upload/products',
        formData,
        {
          headers: {
            'Content-Type': undefined,
          },

          timeout: 120000,

          onUploadProgress: (event) => {
            if (event.total && onProgress) {
              const progress = Math.round(
                (event.loaded * 100) / event.total,
              )

              onProgress(Math.min(progress, 100))
            }
          },
        },
      )

    if (
      !response.data.success ||
      !Array.isArray(response.data.imageUrls) ||
      response.data.imageUrls.length !== files.length
    ) {
      throw new Error(
        'Invalid image upload response',
      )
    }

    return response.data
  },
}

export default uploadService
