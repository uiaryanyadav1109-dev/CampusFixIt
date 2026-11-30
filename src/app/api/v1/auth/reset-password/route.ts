import { db } from "@/lib/db"
import { resetPasswordSchema } from "@/schemas/auth"
import { hashPassword } from "@/lib/password"
import { apiSuccess, apiError, fromZodError } from "@/lib/api"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { hashAuthToken } from "@/lib/auth-tokens"
import { sendPasswordChangedEmail } from "@/lib/email/auth-emails"

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`reset-password:${ip}`, 10, 15 * 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many password reset attempts. Please try again later.")
    }

    const json = await request.json()
    const parsed = resetPasswordSchema.safeParse(json)

    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { token, password } = parsed.data
    const tokenHash = hashAuthToken(token.trim())

    const record = await db.verificationToken.findUnique({
      where: { token: tokenHash },
    })

    if (!record || !record.identifier.startsWith("reset:") || record.expires < new Date()) {
      return apiError(400, "INVALID_TOKEN", "The password reset token is invalid or has expired.")
    }

    const email = record.identifier.slice("reset:".length)
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, isActive: true },
    })

    if (!user || !user.isActive) {
      return apiError(400, "INVALID_TOKEN", "The password reset token is invalid or has expired.")
    }

    const passwordHash = await hashPassword(password)

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash },
      })

      // Invalidate all reset tokens and active DB sessions for this user
      await tx.verificationToken.deleteMany({
        where: { identifier: record.identifier },
      })
      await tx.session.deleteMany({
        where: { userId: user.id },
      })

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "user.password_reset_completed",
          entity: "User",
          entityId: user.id,
        },
      })
    })

    await sendPasswordChangedEmail(user.email, user.name)

    return apiSuccess({
      message: "Password has been reset successfully. You may now sign in with your new credentials.",
    })
  } catch (err) {
    console.error("[reset-password] Unexpected error:", err)
    return apiError(500, "INTERNAL_ERROR", "Unable to reset password.")
  }
}
