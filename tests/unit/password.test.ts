import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '@/lib/password'

describe('Password Security — hashPassword() & verifyPassword()', () => {
  const samplePassword = 'StrongPassword123'

  it('hashes password into salt:hash format', async () => {
    const hash = await hashPassword(samplePassword)
    expect(hash).toContain(':')
    const parts = hash.split(':')
    expect(parts.length).toBe(2)
    expect(parts[0].length).toBe(32) // 16 bytes hex salt
    expect(parts[1].length).toBe(128) // 64 bytes hex hash
  })

  it('generates unique salts and hashes for the same password', async () => {
    const hash1 = await hashPassword(samplePassword)
    const hash2 = await hashPassword(samplePassword)
    expect(hash1).not.toBe(hash2)
  })

  it('verifies correct password against hash', async () => {
    const hash = await hashPassword(samplePassword)
    const isValid = await verifyPassword(samplePassword, hash)
    expect(isValid).toBe(true)
  })

  it('rejects incorrect password against hash', async () => {
    const hash = await hashPassword(samplePassword)
    const isValid = await verifyPassword('WrongPassword999', hash)
    expect(isValid).toBe(false)
  })

  it('safely rejects malformed or invalid hash formats', async () => {
    expect(await verifyPassword(samplePassword, '')).toBe(false)
    expect(await verifyPassword(samplePassword, 'invalidhashstring')).toBe(false)
    expect(await verifyPassword(samplePassword, 'saltwithoutsecondpart:')).toBe(false)
    expect(await verifyPassword(samplePassword, ':hashwithoutsalt')).toBe(false)
  })
})
