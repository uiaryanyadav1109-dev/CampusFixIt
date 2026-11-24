import { db } from '@/lib/db'
import { forgotPasswordSchema } from '@/schemas/auth'
import { apiSuccess, apiError, fromZodError } from '@/lib/api'
import { randomBytes } from 'node:crypto'

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const parsed = forgotPasswordSchema.safeParse(json)

    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { email } = parsed.data
    const normalizedEmail = email.toLowerCase().trim()

    // Look up user (do not leak whether user exists to caller)
    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (user && user.isActive) {
      const resetToken = randomBytes(32).toString('hex')
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour expiry

      await db.verificationToken.create({
        data: {
          identifier: normalizedEmail,
          token: resetToken,
          expires: expiresAt,
        },
      })

      // In production, an email would be dispatched via Resend.
      // Log safely for operational audit:
      console.log(`[auth] Password reset requested for: ${normalizedEmail}`)
    }

    return apiSuccess({
      message: 'If an account exists with this email address, a password reset link has been dispatched.',
    })
  } catch (err) {
    console.error('[forgot-password] Unexpected error:', err)
    return apiError(500, 'INTERNAL_ERROR', 'Unable to process password reset request.')
  }
}
