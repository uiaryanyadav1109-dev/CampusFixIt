import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  validateImageBuffer,
  sanitizeFilename,
  MAX_FILE_SIZE_BYTES,
} from '@/lib/file-validation'
import {
  generateStorageKey,
  verifyStorageKeyOwner,
  saveLocalFile,
  getLocalFile,
  deleteLocalFile,
  getSafeLocalPath,
} from '@/lib/storage'
import * as fs from 'node:fs'

describe('File Content & Magic Byte Validation', () => {
  it('accepts genuine JPEG files with valid magic bytes (FF D8 FF)', () => {
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46])
    const result = validateImageBuffer(validJpeg)
    expect(result.isValid).toBe(true)
    expect(result.detectedMime).toBe('image/jpeg')
  })

  it('accepts genuine PNG files with valid magic bytes (89 50 4E 47 0D 0A 1A 0A)', () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00])
    const result = validateImageBuffer(validPng)
    expect(result.isValid).toBe(true)
    expect(result.detectedMime).toBe('image/png')
  })

  it('accepts genuine WebP files with valid RIFF...WEBP header', () => {
    // 0-3: RIFF, 4-7: size, 8-11: WEBP
    const validWebp = Buffer.from([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x20, 0x00, 0x00, 0x00, // file length
      0x57, 0x45, 0x42, 0x50, // WEBP
      0x56, 0x50, 0x38, 0x20, // VP8
    ])
    const result = validateImageBuffer(validWebp)
    expect(result.isValid).toBe(true)
    expect(result.detectedMime).toBe('image/webp')
  })

  it('rejects executable scripts or text disguised as images', () => {
    const bashScript = Buffer.from('#!/bin/bash\necho "exploit"')
    const htmlFile = Buffer.from('<html><script>alert(1)</script></html>')
    const exeFile = Buffer.from([0x4d, 0x5a, 0x90, 0x00]) // MZ header

    expect(validateImageBuffer(bashScript).isValid).toBe(false)
    expect(validateImageBuffer(htmlFile).isValid).toBe(false)
    expect(validateImageBuffer(exeFile).isValid).toBe(false)
  })

  it('rejects oversized files exceeding 5 MB limit', () => {
    const oversized = Buffer.alloc(MAX_FILE_SIZE_BYTES + 1024)
    oversized[0] = 0xff
    oversized[1] = 0xd8
    oversized[2] = 0xff // fake JPEG header but oversized

    const result = validateImageBuffer(oversized)
    expect(result.isValid).toBe(false)
    expect(result.error).toContain('maximum allowed size of 5 MB')
  })

  it('rejects empty buffers', () => {
    const empty = Buffer.alloc(0)
    expect(validateImageBuffer(empty).isValid).toBe(false)
  })
})

describe('Filename Sanitization & Path Traversal Prevention', () => {
  it('accepts valid photo filenames', () => {
    const res = sanitizeFilename('damage_evidence_1.jpg')
    expect(res.isValid).toBe(true)
    expect(res.extension).toBe('jpg')
  })

  it('blocks path traversal sequences (../, ../../etc/passwd)', () => {
    expect(sanitizeFilename('../../etc/passwd.png').isValid).toBe(false)
    expect(sanitizeFilename('..\\windows\\system32.png').isValid).toBe(false)
  })

  it('rejects dangerous executable extensions', () => {
    expect(sanitizeFilename('exploit.exe').isValid).toBe(false)
    expect(sanitizeFilename('script.sh').isValid).toBe(false)
    expect(sanitizeFilename('webshell.php').isValid).toBe(false)
    expect(sanitizeFilename('vector.svg').isValid).toBe(false)
  })

  it('sanitizes special characters in filenames', () => {
    const res = sanitizeFilename('photo @ library #1 (final).png')
    expect(res.isValid).toBe(true)
    expect(res.safeName).toBe('photo _ library _1 _final_.png')
  })
})

describe('Storage Key Generation & Ownership Verification', () => {
  const testUserId = 'user-uuid-1234'

  it('generates unpredictable storage keys isolated by user UUID', () => {
    const key1 = generateStorageKey(testUserId, 'crack.jpg', 'reports')
    const key2 = generateStorageKey(testUserId, 'crack.jpg', 'reports')

    expect(key1).toMatch(/^reports\/user-uuid-1234\/[a-f0-9\-]+\.jpg$/)
    expect(key2).toMatch(/^reports\/user-uuid-1234\/[a-f0-9\-]+\.jpg$/)
    // UUIDs must be distinct
    expect(key1).not.toBe(key2)
  })

  it('correctly verifies key ownership and prevents cross-user attachment hijacking', () => {
    const userAKey = `reports/user-a-1111/some-uuid.jpg`
    const userB = 'user-b-2222'

    expect(verifyStorageKeyOwner('user-a-1111', userAKey)).toBe(true)
    expect(verifyStorageKeyOwner(userB, userAKey)).toBe(false)
  })
})

describe('Persistent Local Disk Storage Operations', () => {
  const testKey = `reports/test-user/persistent-${Date.now()}.png`
  const samplePngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02])

  afterEach(() => {
    deleteLocalFile(testKey)
  })

  it('persists files to physical disk in .uploads directory', () => {
    saveLocalFile(testKey, samplePngBuffer, 'image/png')

    // Verify file actually exists on physical disk
    const diskPath = getSafeLocalPath(testKey)
    expect(fs.existsSync(diskPath)).toBe(true)

    // Verify reading from disk
    const retrieved = getLocalFile(testKey)
    expect(retrieved).not.toBeNull()
    expect(retrieved!.buffer).toEqual(samplePngBuffer)
    expect(retrieved!.mimeType).toBe('image/png')
    expect(retrieved!.size).toBe(samplePngBuffer.length)
  })

  it('throws an error if a key attempts path traversal in local storage', () => {
    expect(() => getSafeLocalPath('../../../secret.txt')).toThrow('Path traversal detected')
  })
})
