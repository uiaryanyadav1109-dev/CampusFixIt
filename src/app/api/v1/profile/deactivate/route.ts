import { NextRequest } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, apiError, Errors, fromZodError } from "@/lib/api"
import { verifyPassword } from "@/lib/password"

const deactivateSchema = z.object({
  confirmation: z.literal("DEACTIVATE"),
  password: z.string().optional(),
})

export async function POST(request: NextRequest) {
  return withAuth(async (user) => {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = deactivateSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const existing = await db.user.findUnique({
      where: { id: user.id },
      select: { id: true, role: true, passwordHash: true },
    })
    if (!existing) {
      return Errors.notFound("User")
    }

    if (existing.passwordHash) {
      if (!parsed.data.password) {
        return apiError(400, "VALIDATION_ERROR", "Password is required to deactivate your account.")
      }
      const valid = await verifyPassword(parsed.data.password, existing.passwordHash)
      if (!valid) {
        return apiError(403, "FORBIDDEN", "Incorrect password.")
      }
    }

    if (existing.role === "SUPER_ADMIN") {
      const otherActiveSuperAdmins = await db.user.count({
        where: { role: "SUPER_ADMIN", isActive: true, id: { not: existing.id } },
      })
      if (otherActiveSuperAdmins === 0) {
        return apiError(
          409,
          "CONFLICT",
          "Cannot deactivate the only active Super Administrator account."
        )
      }
    }

    // Soft-deactivate user & revoke sessions while preserving institutional Reports & AuditLog
    await db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { isActive: false },
      })
      await tx.session.deleteMany({ where: { userId: user.id } })
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "user.account_deactivated",
          entity: "User",
          entityId: user.id,
        },
      })
    })

    return apiSuccess({ deactivated: true })
  })
}
