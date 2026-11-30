import * as fs from 'node:fs'
import { NextRequest, NextResponse } from 'next/server'
import { saveLocalFile, getLocalFile, getSafeLocalPath, verifyStorageKeyOwner } from '@/lib/storage'
import { validateImageBuffer, MAX_FILE_SIZE_BYTES } from '@/lib/file-validation'
import { Errors, apiError, withAuth } from '@/lib/api'
import { db } from '@/lib/db'

async function handleUpload(request: NextRequest) {
  return withAuth(async (user) => {
    try {
      const key = request.nextUrl.searchParams.get('key')
      if (!key) {
        return Errors.validation([{ path: 'key', message: 'Storage key is required' }])
      }

      if (!key.startsWith('reports/') && !key.startsWith('community/')) {
        return Errors.forbidden()
      }

      // Verify key path safety (prevents path traversal ../)
      let safePath: string
      try {
        safePath = getSafeLocalPath(key)
      } catch {
        return apiError(400, 'PATH_TRAVERSAL_DETECTED', 'Illegal path sequence in storage key')
      }

      if (!verifyStorageKeyOwner(user.id, key)) {
        return Errors.forbidden()
      }

      if (fs.existsSync(safePath)) {
        return Errors.conflict('File already exists for this storage key')
      }

      let buffer: Buffer
      const contentType = request.headers.get('content-type') || 'application/octet-stream'

      // Handle multipart form data
      if (contentType.includes('multipart/form-data')) {
        const formData = await request.formData()
        const file = formData.get('file') as File | null
        if (!file) {
          return Errors.validation([{ path: 'file', message: 'No file provided in form data' }])
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
          return Errors.fileTooLarge()
        }

        buffer = Buffer.from(await file.arrayBuffer())
      } else {
        // Handle direct raw binary PUT/POST
        const arrayBuffer = await request.arrayBuffer()
        buffer = Buffer.from(arrayBuffer)

        if (buffer.length > MAX_FILE_SIZE_BYTES) {
          return Errors.fileTooLarge()
        }
      }

      // Server-Side Magic Byte Content Validation
      const validation = validateImageBuffer(buffer)
      if (!validation.isValid) {
        return apiError(415, 'UNSUPPORTED_MEDIA_TYPE', validation.error || 'Binary content does not match allowed image formats (JPEG, PNG, WebP)')
      }

      // Save to persistent storage with validated MIME type
      saveLocalFile(key, buffer, validation.detectedMime || contentType)
      return NextResponse.json({ success: true, key })
    } catch (err) {
      console.error('[uploads/file] Upload error:', err)
      return Errors.internal()
    }
  })
}

export async function POST(request: NextRequest) {
  return handleUpload(request)
}

export async function PUT(request: NextRequest) {
  return handleUpload(request)
}

/**
 * GET /api/v1/uploads/file?key=...
 * Authenticated streaming endpoint enforcing role & ownership access controls.
 */
export async function GET(request: NextRequest) {
  return withAuth(async (user) => {
    try {
      const key = request.nextUrl.searchParams.get('key')
      if (!key) {
        return Errors.notFound('File')
      }

      try {
        getSafeLocalPath(key)
      } catch {
        return apiError(400, 'PATH_TRAVERSAL_DETECTED', 'Illegal path sequence in storage key')
      }

      // Authorization guard by storage namespace
      if (key.startsWith('reports/')) {
        const parts = key.split('/')
        const ownerId = parts[1]

        const isOwner = user.id === ownerId
        const isSuperAdmin = user.role === 'SUPER_ADMIN'

        if (!isOwner && !isSuperAdmin) {
          if (user.role !== 'STAFF' && user.role !== 'ADMIN') {
            return Errors.forbidden()
          }

          const mediaRecord = await db.reportMedia.findFirst({
            where: { key },
            include: { report: { select: { assigneeId: true, departmentId: true } } },
          })

          if (!mediaRecord?.report) {
            return Errors.forbidden()
          }

          if (user.role === 'STAFF' && mediaRecord.report.assigneeId !== user.id) {
            return Errors.forbidden()
          }

          if (
            user.role === 'ADMIN' &&
            (!user.departmentId || mediaRecord.report.departmentId !== user.departmentId)
          ) {
            return Errors.forbidden()
          }
        }
      } else if (key.startsWith('community/')) {
        const parts = key.split('/')
        const ownerId = parts[1]
        const isOwner = user.id === ownerId
        const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

        if (!isOwner && !isAdmin) {
          const attachment = await db.postAttachment.findFirst({
            where: { key, post: { status: 'ACTIVE' } },
            select: { id: true },
          })
          if (!attachment) {
            return Errors.forbidden()
          }
        }
      } else {
        return Errors.forbidden()
      }

      // Retrieve from persistent storage
      const file = getLocalFile(key)
      if (!file) {
        return Errors.notFound('File')
      }

      return new NextResponse(new Uint8Array(file.buffer), {
        headers: {
          'Content-Type': file.mimeType,
          'Content-Length': file.size.toString(),
          'Cache-Control': 'private, max-age=600',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    } catch (err) {
      console.error('[uploads/file] Retrieval error:', err)
      return Errors.internal()
    }
  })
}
