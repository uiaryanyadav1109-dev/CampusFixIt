import { withAuth, fromZodError, apiCreated } from '@/lib/api'
import { uploadSignSchema } from '@/schemas/reports'
import { generateStorageKey, getSignedUploadUrl } from '@/lib/storage'

/**
 * POST /api/v1/uploads/sign
 * Generates a signed upload URL and storage key for client-side photograph uploading.
 */
export async function POST(request: Request) {
  return withAuth(async (user) => {
    try {
      const json = await request.json()
      const parsed = uploadSignSchema.safeParse(json)

      if (!parsed.success) {
        return fromZodError(parsed.error)
      }

      const { filename, mimeType } = parsed.data
      const key = generateStorageKey(user.id, filename)
      const uploadDetails = await getSignedUploadUrl(key, mimeType)

      return apiCreated(uploadDetails)
    } catch (err) {
      console.error('[uploads/sign] Error creating upload signature:', err)
      return Response.json(
        { error: { code: 'INTERNAL_ERROR', message: 'Failed to generate upload signature' } },
        { status: 500 }
      )
    }
  })
}
