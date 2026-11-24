import { db } from '@/lib/db'
import { resetPasswordSchema } from '@/schemas/auth'
import { hashPassword } from '@/lib/password'
import { apiSuccess, apiError, fromZodError } from '@/lib/api'

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const parsed = resetPasswordSchema.safeParse(json)

    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { token, password } = parsed.data

    // Find and validate token
    const record = await db.verificationToken.findUnique({
      where: { token },
    })

    if (!record || record.expires < new Date()) {
      return apiError(400, 'INVALID_TOKEN', 'The password reset token is invalid or has expired.')
    }

    // Hash new password
    const passwordHash = await hashPassword(password)

    // Update user password
    await db.user.update({
      where: { email: record.identifier },
      data: { passwordHash },
    })

    // Consume single-use token
    await db.verificationToken.delete({
      where: { token },
    })

    return apiSuccess({
      message: 'Password has been reset successfully. You may now sign in with your new credentials.',
    })
  } catch (err) {
    console.error('[reset-password] Unexpected error:', err)
    return apiError(500, 'INTERNAL_ERROR', 'Unable to reset password.')
  }
}
