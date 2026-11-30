import { db } from "@/lib/db"
import { hashPassword } from "@/lib/password"
import { registerSchema } from "@/schemas/auth"
import { apiCreated, apiError, fromZodError } from "@/lib/api"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { generateAuthToken, verifyIdentifier } from "@/lib/auth-tokens"
import { sendAuthVerificationEmail } from "@/lib/email/auth-emails"

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many registration attempts. Please try again later.")
    }

    const json = await request.json()
    const parsed = registerSchema.safeParse(json)

    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { name, email, password, campusId, departmentId } = parsed.data
    const normalizedEmail = email.toLowerCase().trim()

    const existingEmail = await db.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingEmail) {
      return apiError(409, "CONFLICT", "An account with this email address already exists.")
    }

    if (campusId && campusId.trim()) {
      const existingCampusId = await db.user.findFirst({
        where: { campusId: campusId.trim() },
      })
      if (existingCampusId) {
        return apiError(409, "CONFLICT", "An account with this Campus ID already exists.")
      }
    }

    let validDepartmentId: string | null = null
    if (departmentId) {
      try {
        const dept = await db.department.findFirst({
          where: {
            OR: [
              { id: departmentId },
              { name: { equals: departmentId, mode: "insensitive" } },
            ],
          },
        })
        if (dept) {
          validDepartmentId = dept.id
        }
      } catch {
        // Ignore invalid optional department lookup
      }
    }

    const passwordHash = await hashPassword(password)
    const { rawToken, tokenHash } = generateAuthToken()
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    const user = await db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          campusId: campusId?.trim() || null,
          passwordHash,
          role: "REPORTER", // Public registration strictly enforces REPORTER
          departmentId: validDepartmentId,
          isActive: true,
          emailVerified: null,
        },
        select: {
          id: true,
          name: true,
          email: true,
          campusId: true,
          role: true,
          createdAt: true,
        },
      })

      await tx.verificationToken.create({
        data: {
          identifier: verifyIdentifier(normalizedEmail),
          token: tokenHash,
          expires: expiresAt,
        },
      })

      await tx.auditLog.create({
        data: {
          actorId: created.id,
          action: "user.registered",
          entity: "User",
          entityId: created.id,
          metadata: { role: "REPORTER" },
        },
      })

      return created
    })

    const emailResult = await sendAuthVerificationEmail(normalizedEmail, name, rawToken)

    return apiCreated({
      user,
      emailVerificationRequired: emailResult.configured,
      emailSent: emailResult.sent,
      message: emailResult.sent
        ? "Account created. Please check your email to verify your address before signing in."
        : emailResult.configured
        ? "Account created, but verification email delivery failed. You can request a new verification link."
        : "Account created successfully. Email delivery is not configured on this server; you can sign in now.",
    })
  } catch (err) {
    console.error("[register] Unexpected error:", err)
    return apiError(500, "INTERNAL_ERROR", "Failed to register account. Please try again.")
  }
}
