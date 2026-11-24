import { NextRequest, NextResponse } from 'next/server'
import { saveLocalFile, getLocalFile } from '@/lib/storage'
import { Errors } from '@/lib/api'

async function handleUpload(request: NextRequest) {
  try {
    const key = request.nextUrl.searchParams.get('key')
    if (!key) {
      return Errors.validation([{ path: 'key', message: 'Storage key is required' }])
    }

    const contentType = request.headers.get('content-type') || 'application/octet-stream'

    // Handle multipart form data
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file') as File | null
      if (!file) {
        return Errors.validation([{ path: 'file', message: 'No file provided in form data' }])
      }

      if (file.size > 5 * 1024 * 1024) {
        return Errors.fileTooLarge()
      }

      const buffer = Buffer.from(await file.arrayBuffer())
      saveLocalFile(key, buffer, file.type || 'image/jpeg')
      return NextResponse.json({ success: true, key })
    }

    // Handle direct raw binary PUT/POST
    const arrayBuffer = await request.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    if (buffer.length > 5 * 1024 * 1024) {
      return Errors.fileTooLarge()
    }

    saveLocalFile(key, buffer, contentType)
    return NextResponse.json({ success: true, key })
  } catch (err) {
    console.error('[uploads/file] Upload error:', err)
    return Errors.internal()
  }
}

export async function POST(request: NextRequest) {
  return handleUpload(request)
}

export async function PUT(request: NextRequest) {
  return handleUpload(request)
}

export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get('key')
  if (!key) {
    return Errors.notFound('File')
  }

  const file = getLocalFile(key)
  if (!file) {
    return Errors.notFound('File')
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      'Content-Type': file.mimeType,
      'Content-Length': file.size.toString(),
      'Cache-Control': 'private, max-age=600',
    },
  })
}
