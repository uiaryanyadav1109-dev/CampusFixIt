import { describe, it, expect } from 'vitest'
import { loginSchema, registerSchema, forgotPasswordSchema, resetPasswordSchema } from '@/schemas/auth'
import { env } from '@/lib/env'

describe('Auth Zod Schemas', () => {
  const domain = env.ALLOWED_EMAIL_DOMAIN

  describe('loginSchema', () => {
    it('accepts valid email and password', () => {
      const result = loginSchema.safeParse({
        emailOrCampusId: `user@${domain}`,
        password: 'Password123',
      })
      expect(result.success).toBe(true)
    })

    it('accepts campus ID and password', () => {
      const result = loginSchema.safeParse({
        emailOrCampusId: 'STU-2026-0042',
        password: 'Password123',
      })
      expect(result.success).toBe(true)
    })

    it('rejects empty credentials', () => {
      const result = loginSchema.safeParse({
        emailOrCampusId: '',
        password: '',
      })
      expect(result.success).toBe(false)
    })
  })

  describe('registerSchema', () => {
    const validRegistration = {
      name: 'Aryan Yadav',
      email: `aryan.yadav@${domain}`,
      campusId: 'STU-2026-001',
      password: 'SecurePassword1',
      confirmPassword: 'SecurePassword1',
      agreedToTerms: true,
    }

    it('accepts valid registration input', () => {
      const result = registerSchema.safeParse(validRegistration)
      expect(result.success).toBe(true)
    })

    it('rejects external email domains', () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        email: 'attacker@gmail.com',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('restricted to authorized campus email')
      }
    })

    it('enforces password complexity (uppercase, lowercase, number, length >= 8)', () => {
      const weakPasswords = [
        'short1A', // too short
        'alllowercase1', // missing uppercase
        'ALLUPPERCASE1', // missing lowercase
        'NoNumbersHere', // missing number
      ]

      for (const pwd of weakPasswords) {
        const result = registerSchema.safeParse({
          ...validRegistration,
          password: pwd,
          confirmPassword: pwd,
        })
        expect(result.success).toBe(false)
      }
    })

    it('rejects mismatched password confirmation', () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        confirmPassword: 'DifferentPassword1',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Passwords do not match')
      }
    })

    it('requires agreeing to terms and privacy policy', () => {
      const result = registerSchema.safeParse({
        ...validRegistration,
        agreedToTerms: false,
      })
      expect(result.success).toBe(false)
    })
  })

  describe('forgotPasswordSchema & resetPasswordSchema', () => {
    it('validates email for password recovery', () => {
      expect(forgotPasswordSchema.safeParse({ email: `user@${domain}` }).success).toBe(true)
      expect(forgotPasswordSchema.safeParse({ email: 'invalid-email' }).success).toBe(false)
    })

    it('validates reset token and password matching', () => {
      const validReset = {
        token: 'valid-reset-token-12345',
        password: 'NewSecurePassword1',
        confirmPassword: 'NewSecurePassword1',
      }
      expect(resetPasswordSchema.safeParse(validReset).success).toBe(true)

      const mismatchedReset = {
        ...validReset,
        confirmPassword: 'MismatchPassword2',
      }
      expect(resetPasswordSchema.safeParse(mismatchedReset).success).toBe(false)
    })
  })
})
