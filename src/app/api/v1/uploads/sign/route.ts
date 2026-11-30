import { withAuth, fromZodError, apiCreated, apiError, Errors } from '@/lib/api'
import { uploadSignSchema } from '@/schemas/reports'
import { generateStorageKey, getSignedUploadUrl } from '@/lib/storage'
import { sanitizeFilename } from '@/lib/file-validation'
import { checkRateLimit } from '@/lib/rate-limit'

/**
 * POST /api/v1/uploads/sign
 * Generates a cryptographically signed upload URL and storage key for client-side photograph uploading.
 */
export async function POST(request: Request) {
  return withAuth(async (user) => {
    try {
      const rl = checkRateLimit(`upload-sign:${user.id}`, 30, 60 * 60 * 1000)
      if (!rl.allowed) {
        return Errors.rateLimited()
      }

      const json = await request.json()
      const parsed = uploadSignSchema.safeParse(json)

      if (!parsed.success) {
        return fromZodError(parsed.error)
      }

      const { filename, mimeType } = parsed.data

      // Sanitize filename and block path traversal / executable extensions
      const sanitized = sanitizeFilename(filename)
      if (!sanitized.isValid) {
        return apiError(400, 'VALIDATION_ERROR', sanitized.error || 'Invalid filename')
      }

      const key = generateStorageKey(user.id, sanitized.safeName)
      const uploadDetails = await getSignedUploadUrl(key, mimeType)

      return apiCreated(uploadDetails)
    } catch (err) {
      console.error('[uploads/sign] Error creating upload signature:', err)
      return Errors.internal()
    }
  })
}
