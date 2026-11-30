import { z } from "zod"
import { db } from "@/lib/db"
import { apiSuccess, apiError, fromZodError } from "@/lib/api"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { generateAuthToken, verifyIdentifier } from "@/lib/auth-tokens"
import { sendAuthVerificationEmail } from "@/lib/email/auth-emails"
import { isEmailDeliveryConfigured } from "@/lib/auth"

const resendSchema = z.object({
  email: z.string().email("Please enter a valid email address").trim(),
})

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`resend-verify:${ip}`, 5, 15 * 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many requests. Please wait before requesting another email.")
    }

    const json = await request.json()
    const parsed = resendSchema.safeParse(json)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    if (!isEmailDeliveryConfigured()) {
      return apiError(
        503,
        "EMAIL_NOT_CONFIGURED",
        "Email delivery is not currently configured on this server."
      )
    }

    const normalizedEmail = parsed.data.email.toLowerCase().trim()
    const emailRl = checkRateLimit(`resend-email:${normalizedEmail}`, 3, 15 * 60 * 1000)
    if (!emailRl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many requests. Please wait before requesting another email.")
    }

    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, emailVerified: true, isActive: true },
    })

    if (user && user.isActive && !user.emailVerified) {
      const { rawToken, tokenHash } = generateAuthToken()
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
      const identifier = verifyIdentifier(normalizedEmail)

      await db.$transaction(async (tx) => {
        await tx.verificationToken.deleteMany({ where: { identifier } })
        await tx.verificationToken.create({
          data: {
            identifier,
            token: tokenHash,
            expires: expiresAt,
          },
        })
      })

      await sendAuthVerificationEmail(normalizedEmail, user.name, rawToken)
    }

    return apiSuccess({
      message: "If an unverified account exists for this email, a new verification link has been sent.",
    })
  } catch (err) {
    console.error("[resend-verification] Unexpected error:", err)
    return apiError(500, "INTERNAL_ERROR", "Unable to resend verification email.")
  }
}
