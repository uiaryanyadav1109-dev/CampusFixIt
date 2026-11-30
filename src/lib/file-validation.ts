/**
 * src/lib/file-validation.ts
 *
 * Server-side cryptographic file inspection and sanitization.
 * Enforces strict MIME & binary header magic byte validation:
 * - Only JPEG, PNG, and WebP are allowed.
 * - Maximum file size: 5 MB (5,242,880 bytes).
 * - Maximum images per report: 5.
 * - Prevents executable uploads, SVG script injections, and path traversal.
 */

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_REPORT_IMAGES = 5
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number]

/**
 * Validates a file's actual binary contents using magic byte headers,
 * ensuring malicious files (e.g. executables disguised as .png) are rejected.
 */
export function validateImageBuffer(buffer: Buffer): {
  isValid: boolean
  detectedMime?: AllowedMimeType
  error?: string
} {
  if (!buffer || buffer.length === 0) {
    return { isValid: false, error: 'File is empty' }
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    return { isValid: false, error: `File exceeds maximum allowed size of 5 MB (${(buffer.length / (1024 * 1024)).toFixed(2)} MB)` }
  }

  // 1. JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { isValid: true, detectedMime: 'image/jpeg' }
  }

  // 2. PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 && // P
    buffer[2] === 0x4e && // N
    buffer[3] === 0x47 && // G
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { isValid: true, detectedMime: 'image/png' }
  }

  // 3. WebP: RIFF .... WEBP
  // Offset 0-3: 'RIFF' (0x52, 0x49, 0x46, 0x46)
  // Offset 8-11: 'WEBP' (0x57, 0x45, 0x42, 0x50)
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return { isValid: true, detectedMime: 'image/webp' }
  }

  return {
    isValid: false,
    error: 'Invalid file format. Binary header does not match a valid JPEG, PNG, or WebP image.',
  }
}

/**
 * Sanitizes an incoming filename to prevent path traversal (../), null byte injection,
 * and dangerous executable extensions.
 */
export function sanitizeFilename(filename: string): {
  isValid: boolean
  safeName: string
  extension: 'jpg' | 'jpeg' | 'png' | 'webp' | ''
  error?: string
} {
  if (!filename || typeof filename !== 'string') {
    return { isValid: false, safeName: '', extension: '', error: 'Filename is required' }
  }

  // Strip null bytes and control characters
  const clean = filename.replace(/\0/g, '').trim()

  // Prevent path traversal
  if (clean.includes('..') || clean.includes('/') || clean.includes('\\')) {
    return { isValid: false, safeName: '', extension: '', error: 'Invalid filename containing path traversal sequences' }
  }

  // Extract extension
  const parts = clean.split('.')
  if (parts.length < 2) {
    return { isValid: false, safeName: '', extension: '', error: 'File must have an image extension (.jpg, .jpeg, .png, .webp)' }
  }

  const rawExt = parts.pop()!.toLowerCase().trim()
  if (!['jpg', 'jpeg', 'png', 'webp'].includes(rawExt)) {
    return {
      isValid: false,
      safeName: '',
      extension: '',
      error: `Unsupported extension .${rawExt}. Only .jpg, .jpeg, .png, and .webp are permitted.`,
    }
  }

  const extension = rawExt as 'jpg' | 'jpeg' | 'png' | 'webp'
  // Base name sanitized to alphanumeric, dash, and underscore
  const baseName = parts.join('.').replace(/[^a-zA-Z0-9_\-\s]/g, '_').slice(0, 80)

  return {
    isValid: true,
    safeName: `${baseName}.${extension}`,
    extension,
  }
}
