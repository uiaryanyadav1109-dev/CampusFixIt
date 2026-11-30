import { z } from "zod"
import { db } from "@/lib/db"
import { apiSuccess, apiError, fromZodError } from "@/lib/api"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { hashAuthToken } from "@/lib/auth-tokens"

const verifySchema = z.object({
  token: z.string().min(1, "Verification token is required"),
})

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`verify-email:${ip}`, 15, 15 * 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many verification attempts. Please try again later.")
    }

    const json = await request.json()
    const parsed = verifySchema.safeParse(json)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const tokenHash = hashAuthToken(parsed.data.token.trim())
    const record = await db.verificationToken.findUnique({
      where: { token: tokenHash },
    })

    if (!record || !record.identifier.startsWith("verify:") || record.expires < new Date()) {
      return apiError(400, "INVALID_TOKEN", "The verification link is invalid or has expired.")
    }

    const email = record.identifier.slice("verify:".length)
    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, emailVerified: true, isActive: true },
    })

    if (!user || !user.isActive) {
      return apiError(400, "INVALID_TOKEN", "The verification link is invalid or has expired.")
    }

    if (user.emailVerified) {
      await db.verificationToken.deleteMany({
        where: { identifier: record.identifier },
      })
      return apiSuccess({
        alreadyVerified: true,
        message: "Your email address is already verified. You can sign in.",
      })
    }

    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      })

      await tx.verificationToken.deleteMany({
        where: { identifier: record.identifier },
      })

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "user.email_verified",
          entity: "User",
          entityId: user.id,
        },
      })
    })

    return apiSuccess({
      alreadyVerified: false,
      message: "Email verified successfully. You may now sign in.",
    })
  } catch (err) {
    console.error("[verify-email] Unexpected error:", err)
    return apiError(500, "INTERNAL_ERROR", "Unable to verify email address.")
  }
}
