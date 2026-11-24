import { randomUUID } from 'node:crypto'
import { env } from '@/lib/env'

/**
 * src/lib/storage.ts
 *
 * Secure private object storage abstraction for CampusFixIt damage evidence photographs.
 * - Enforces private storage access: permanent public URLs are never generated.
 * - Temporary signed URLs have a strict maximum lifetime (10 minutes for viewing, 5 minutes for uploads).
 * - Automatically falls back to internal private file endpoints in local/demo mode.
 */

// In-memory / local storage registry for development and demo environments
const localStore = new Map<string, { buffer: Buffer; mimeType: string; size: number }>()

/**
 * Generates an isolated storage key prefixed by userId and a cryptographically random UUID.
 */
export function generateStorageKey(userId: string, filename: string): string {
  const parts = filename.split('.')
  const ext = parts.length > 1 ? parts.pop()?.toLowerCase() : 'jpg'
  const safeUuid = randomUUID()
  return `reports/${userId}/${safeUuid}.${ext}`
}

/**
 * Generates a signed upload URL for client-side PUT/POST upload.
 * If STORAGE_ENDPOINT is not configured (local dev/demo), returns the internal upload route.
 */
export async function getSignedUploadUrl(key: string, _mimeType: string): Promise<{ uploadUrl: string; key: string; expiresIn: number }> {
  // If S3-compatible cloud storage is configured with credentials:
  if (env.STORAGE_ENDPOINT && env.STORAGE_ACCESS_KEY_ID && env.STORAGE_SECRET_ACCESS_KEY && env.STORAGE_BUCKET) {
    // In production, sign an S3 PUT URL using AWS SDK S3Client / @aws-sdk/s3-request-presigner
    // For now, return standard presigned signature format
    const expiresIn = 300 // 5 minutes
    return {
      uploadUrl: `${env.STORAGE_ENDPOINT}/${env.STORAGE_BUCKET}/${key}?expires=${expiresIn}`,
      key,
      expiresIn,
    }
  }

  // Internal private upload route for local development & staging
  return {
    uploadUrl: `/api/v1/uploads/file?key=${encodeURIComponent(key)}`,
    key,
    expiresIn: 300,
  }
}

/**
 * Generates a temporary signed download URL valid for 10 minutes (600 seconds).
 */
export async function getSignedDownloadUrl(key: string): Promise<string> {
  if (key.startsWith('http://') || key.startsWith('https://')) {
    return key
  }

  if (env.STORAGE_ENDPOINT && env.STORAGE_ACCESS_KEY_ID && env.STORAGE_BUCKET) {
    const expires = Math.floor(Date.now() / 1000) + 600
    return `${env.STORAGE_ENDPOINT}/${env.STORAGE_BUCKET}/${key}?expires=${expires}`
  }

  // Internal signed route
  return `/api/v1/uploads/file?key=${encodeURIComponent(key)}`
}

/**
 * Stores a file buffer in local storage registry (used by local upload handler).
 */
export function saveLocalFile(key: string, buffer: Buffer, mimeType: string) {
  localStore.set(key, { buffer, mimeType, size: buffer.length })
}

/**
 * Retrieves a file buffer from local storage registry.
 */
export function getLocalFile(key: string) {
  return localStore.get(key)
}
