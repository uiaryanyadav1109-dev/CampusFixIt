import { db } from "@/lib/db"
import { forgotPasswordSchema } from "@/schemas/auth"
import { apiSuccess, apiError, fromZodError } from "@/lib/api"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { generateAuthToken, resetIdentifier } from "@/lib/auth-tokens"
import { sendPasswordResetEmail } from "@/lib/email/auth-emails"

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`forgot-password:${ip}`, 5, 15 * 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many password reset requests. Please try again later.")
    }

    const json = await request.json()
    const parsed = forgotPasswordSchema.safeParse(json)

    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const normalizedEmail = parsed.data.email.toLowerCase().trim()
    const emailRl = checkRateLimit(`forgot-email:${normalizedEmail}`, 3, 15 * 60 * 1000)
    if (!emailRl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many password reset requests. Please try again later.")
    }

    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, isActive: true },
    })

    if (user && user.isActive) {
      const { rawToken, tokenHash } = generateAuthToken()
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour expiry
      const identifier = resetIdentifier(normalizedEmail)

      await db.$transaction(async (tx) => {
        await tx.verificationToken.deleteMany({ where: { identifier } })
        await tx.verificationToken.create({
          data: {
            identifier,
            token: tokenHash,
            expires: expiresAt,
          },
        })
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: "user.password_reset_requested",
            entity: "User",
            entityId: user.id,
          },
        })
      })

      await sendPasswordResetEmail(normalizedEmail, user.name, rawToken)
    }

    return apiSuccess({
      message: "If an account exists for this email, you will receive instructions to reset your password.",
    })
  } catch (err) {
    console.error("[forgot-password] Unexpected error:", err)
    return apiError(500, "INTERNAL_ERROR", "Unable to process password reset request.")
  }
}
