import { randomUUID, createHmac, createHash } from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { env } from '@/lib/env'
import { sanitizeFilename } from '@/lib/file-validation'

/**
 * src/lib/storage.ts
 *
 * Production-Ready Persistent Object Storage Abstraction for CampusFixIt.
 *
 * Supports:
 * 1. S3-Compatible Cloud Storage (Cloudflare R2, AWS S3, Neon Storage, MinIO)
 *    - Uses native Node.js crypto for standard AWS SigV4 presigned PUT/GET URLs.
 *    - 5-minute expiry on upload URLs; 10-minute expiry on download URLs.
 * 2. Persistent Local Disk Storage (.uploads/ directory)
 *    - Automatically used in development or when cloud credentials are not supplied.
 *    - Files and metadata persist on physical disk across server restarts.
 * 3. Strict Access Control & Ownership Isolation
 *    - Unpredictable UUIDv4 keys prefixed by userId (`reports/${userId}/${uuid}.${ext}`).
 *    - Path traversal guards preventing directory escape.
 */

const LOCAL_STORAGE_DIR = path.join(process.cwd(), '.uploads')

// Ensure local storage directory exists
if (!fs.existsSync(LOCAL_STORAGE_DIR)) {
  fs.mkdirSync(LOCAL_STORAGE_DIR, { recursive: true })
}

/**
 * Safely resolves a storage key to a local filesystem path, preventing path traversal attacks.
 */
export function getSafeLocalPath(key: string): string {
  // Reject keys containing directory traversal sequences
  if (!key || key.includes('..')) {
    throw new Error('Path traversal detected in storage key')
  }

  const baseDir = path.resolve(LOCAL_STORAGE_DIR)
  const fullPath = path.resolve(baseDir, key)

  // Assert path stays strictly inside LOCAL_STORAGE_DIR
  if (fullPath === baseDir || !fullPath.startsWith(baseDir + path.sep)) {
    throw new Error('Path traversal detected in storage key')
  }

  return fullPath
}

/**
 * Generates an unpredictable storage key prefixed by userId and kind.
 */
export function generateStorageKey(userId: string, filename: string, kind: 'reports' | 'community' = 'reports'): string {
  const sanitized = sanitizeFilename(filename)
  const ext = sanitized.isValid ? sanitized.extension : 'jpg'
  const safeUuid = randomUUID()
  return `${kind}/${userId}/${safeUuid}.${ext}`
}

/**
 * Validates whether a storage key belongs to the specified user.
 */
export function verifyStorageKeyOwner(userId: string, key: string): boolean {
  if (!key || typeof key !== 'string') return false
  const parts = key.split('/')
  // Pattern: [kind]/[userId]/[uuid].[ext]
  return parts.length >= 3 && parts[1] === userId
}

// ---------------------------------------------------------------------------
// AWS Signature Version 4 (SigV4) Presigned URL Generator
// Compatible with AWS S3, Cloudflare R2, Neon Storage, and MinIO.
// ---------------------------------------------------------------------------

function sha256(data: string | Buffer): string {
  return createHash('sha256').update(data).digest('hex')
}

function hmac(key: string | Buffer, data: string): Buffer {
  return createHmac('sha256', key).update(data).digest()
}

function getSignatureKey(key: string, dateStamp: string, regionName: string, serviceName: string): Buffer {
  const kDate = hmac('AWS4' + key, dateStamp)
  const kRegion = createHmac('sha256', kDate).update(regionName).digest()
  const kService = createHmac('sha256', kRegion).update(serviceName).digest()
  return createHmac('sha256', kService).update('aws4_request').digest()
}

/**
 * Creates a cryptographically signed S3 SigV4 presigned URL.
 */
function createS3PresignedUrl(options: {
  method: 'GET' | 'PUT'
  endpoint: string
  bucket: string
  key: string
  region: string
  accessKeyId: string
  secretAccessKey: string
  expiresInSeconds: number
}): string {
  const { method, endpoint, bucket, key, region, accessKeyId, secretAccessKey, expiresInSeconds } = options

  const now = new Date()
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const dateStamp = amzDate.slice(0, 8)

  const urlObj = new URL(endpoint)
  const host = urlObj.host

  // Virtual-host style or path-style URI
  const canonicalUri = `/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`
  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`

  const queryParams = new URLSearchParams({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${accessKeyId}/${credentialScope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': expiresInSeconds.toString(),
    'X-Amz-SignedHeaders': 'host',
  })

  // Sort query parameters lexicographically
  queryParams.sort()
  const canonicalQueryString = queryParams.toString()

  const canonicalHeaders = `host:${host}\n`
  const signedHeaders = 'host'
  const payloadHash = 'UNSIGNED-PAYLOAD'

  const canonicalRequest = `${method}\n${canonicalUri}\n${canonicalQueryString}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`

  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${sha256(canonicalRequest)}`
  const signingKey = getSignatureKey(secretAccessKey, dateStamp, region, 's3')
  const signature = createHmac('sha256', signingKey).update(stringToSign).digest('hex')

  return `${urlObj.origin}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`
}

/**
 * Generates a signed upload URL for client-side PUT upload.
 */
export async function getSignedUploadUrl(
  key: string,
  _mimeType: string
): Promise<{ uploadUrl: string; key: string; expiresIn: number }> {
  const expiresIn = 300 // 5 minutes

  // If cloud S3-compatible storage is configured with full credentials:
  if (env.STORAGE_ENDPOINT && env.STORAGE_ACCESS_KEY_ID && env.STORAGE_SECRET_ACCESS_KEY && env.STORAGE_BUCKET) {
    const uploadUrl = createS3PresignedUrl({
      method: 'PUT',
      endpoint: env.STORAGE_ENDPOINT,
      bucket: env.STORAGE_BUCKET,
      key,
      region: env.STORAGE_REGION || 'auto',
      accessKeyId: env.STORAGE_ACCESS_KEY_ID,
      secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
      expiresInSeconds: expiresIn,
    })

    return { uploadUrl, key, expiresIn }
  }

  // Internal persistent upload endpoint for local development
  return {
    uploadUrl: `/api/v1/uploads/file?key=${encodeURIComponent(key)}`,
    key,
    expiresIn,
  }
}

/**
 * Generates a temporary signed download URL valid for 10 minutes (600 seconds).
 */
export async function getSignedDownloadUrl(key: string): Promise<string> {
  if (key.startsWith('http://') || key.startsWith('https://')) {
    return key
  }

  const expiresIn = 600 // 10 minutes

  if (env.STORAGE_ENDPOINT && env.STORAGE_ACCESS_KEY_ID && env.STORAGE_SECRET_ACCESS_KEY && env.STORAGE_BUCKET) {
    return createS3PresignedUrl({
      method: 'GET',
      endpoint: env.STORAGE_ENDPOINT,
      bucket: env.STORAGE_BUCKET,
      key,
      region: env.STORAGE_REGION || 'auto',
      accessKeyId: env.STORAGE_ACCESS_KEY_ID,
      secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
      expiresInSeconds: expiresIn,
    })
  }

  // Internal streaming route
  return `/api/v1/uploads/file?key=${encodeURIComponent(key)}`
}

/**
 * Persistently writes a binary file buffer to the local storage directory.
 */
export function saveLocalFile(key: string, buffer: Buffer, mimeType: string) {
  const filePath = getSafeLocalPath(key)
  const dirPath = path.dirname(filePath)

  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }

  fs.writeFileSync(filePath, buffer)

  // Write companion metadata file
  const metaPath = `${filePath}.meta.json`
  fs.writeFileSync(
    metaPath,
    JSON.stringify(
      {
        key,
        mimeType,
        size: buffer.length,
        createdAt: new Date().toISOString(),
      },
      null,
      2
    )
  )
}

/**
 * Reads a binary file and its metadata from persistent local storage.
 */
export function getLocalFile(key: string): { buffer: Buffer; mimeType: string; size: number } | null {
  try {
    const filePath = getSafeLocalPath(key)
    if (!fs.existsSync(filePath)) {
      return null
    }

    const buffer = fs.readFileSync(filePath)
    const metaPath = `${filePath}.meta.json`

    let mimeType = 'image/jpeg'
    if (fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
        if (meta.mimeType) mimeType = meta.mimeType
      } catch {
        // Fall back to extension detection
      }
    }

    return {
      buffer,
      mimeType,
      size: buffer.length,
    }
  } catch {
    return null
  }
}

/**
 * Deletes a file and its metadata from persistent local storage.
 */
export function deleteLocalFile(key: string): boolean {
  try {
    const filePath = getSafeLocalPath(key)
    let deleted = false
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
      deleted = true
    }
    const metaPath = `${filePath}.meta.json`
    if (fs.existsSync(metaPath)) {
      fs.unlinkSync(metaPath)
    }
    return deleted
  } catch {
    return false
  }
}

/**
 * Recursively scans the persistent local storage directory and returns all stored keys.
 */
export function listLocalFiles(): Array<{ key: string; size: number; createdAt: Date }> {
  const results: Array<{ key: string; size: number; createdAt: Date }> = []

  function walk(currentDir: string) {
    if (!fs.existsSync(currentDir)) return
    const entries = fs.readdirSync(currentDir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name)
      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (!entry.name.endsWith('.meta.json')) {
        const stat = fs.statSync(fullPath)
        const relKey = path.relative(LOCAL_STORAGE_DIR, fullPath).replace(/\\/g, '/')
        results.push({
          key: relKey,
          size: stat.size,
          createdAt: stat.birthtime,
        })
      }
    }
  }

  walk(LOCAL_STORAGE_DIR)
  return results
}
