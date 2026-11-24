import { describe, it, expect } from 'vitest'
import { isAllowedCampusEmail } from '@/lib/auth'
import { env } from '@/lib/env'

describe('Authentication — isAllowedCampusEmail()', () => {
  const domain = env.ALLOWED_EMAIL_DOMAIN

  it('accepts valid emails on the allowed campus domain', () => {
    expect(isAllowedCampusEmail(`student@${domain}`)).toBe(true)
    expect(isAllowedCampusEmail(`faculty.member@${domain}`)).toBe(true)
    expect(isAllowedCampusEmail(`staff_01@${domain}`)).toBe(true)
  })

  it('is case-insensitive and trims whitespace', () => {
    expect(isAllowedCampusEmail(`Student@${domain.toUpperCase()}`)).toBe(true)
    expect(isAllowedCampusEmail(`  alice@${domain}  `)).toBe(true)
  })

  it('rejects external commercial email domains', () => {
    expect(isAllowedCampusEmail('student@gmail.com')).toBe(false)
    expect(isAllowedCampusEmail('staff@outlook.com')).toBe(false)
    expect(isAllowedCampusEmail('admin@yahoo.com')).toBe(false)
  })

  it('rejects spoofed or malicious domain suffixes and prefixes', () => {
    expect(isAllowedCampusEmail(`attacker@evil${domain}`)).toBe(false)
    expect(isAllowedCampusEmail(`attacker@${domain}.attacker.com`)).toBe(false)
    expect(isAllowedCampusEmail(`${domain}@attacker.com`)).toBe(false)
  })

  it('rejects null, undefined, and empty string inputs', () => {
    expect(isAllowedCampusEmail(null)).toBe(false)
    expect(isAllowedCampusEmail(undefined)).toBe(false)
    expect(isAllowedCampusEmail('')).toBe(false)
    expect(isAllowedCampusEmail('   ')).toBe(false)
    expect(isAllowedCampusEmail('not-an-email')).toBe(false)
  })
})
