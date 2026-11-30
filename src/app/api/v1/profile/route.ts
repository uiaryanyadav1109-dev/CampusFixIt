import { NextRequest } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, Errors, fromZodError } from "@/lib/api"
import { hashPassword, verifyPassword } from "@/lib/password"

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100).optional(),
    campusId: z.string().trim().max(40).nullable().optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(8, "New password must be at least 8 characters").max(128).optional(),
  })
  .refine(
    (data) => {
      if (data.newPassword && !data.currentPassword) return false
      return true
    },
    {
      message: "Current password is required to set a new password",
      path: ["currentPassword"],
    }
  )

export async function GET() {
  return withAuth(async (user) => {
    const profile = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        campusId: true,
        image: true,
        role: true,
        isActive: true,
        passwordHash: true,
        createdAt: true,
        department: {
          select: { id: true, name: true },
        },
        _count: {
          select: {
            reportsCreated: true,
            reportsAssigned: true,
            communityPosts: true,
            communityComments: true,
          },
        },
      },
    })

    if (!profile) {
      return Errors.notFound("User")
    }

    const { passwordHash, ...safeProfile } = profile
    return apiSuccess({
      ...safeProfile,
      hasPassword: Boolean(passwordHash),
    })
  })
}

export async function PATCH(request: NextRequest) {
  return withAuth(async (user) => {
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return Errors.validation([{ path: "body", message: "Invalid JSON payload" }])
    }

    const parsed = updateProfileSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { name, campusId, currentPassword, newPassword } = parsed.data

    const existing = await db.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true },
    })
    if (!existing) {
      return Errors.notFound("User")
    }

    const updateData: {
      name?: string
      campusId?: string | null
      passwordHash?: string
    } = {}

    if (name !== undefined) updateData.name = name
    if (campusId !== undefined) updateData.campusId = campusId || null

    if (newPassword) {
      if (!existing.passwordHash) {
        return Errors.validation([
          {
            path: "currentPassword",
            message: "Password login is not enabled for this OAuth account",
          },
        ])
      }
      const valid = await verifyPassword(currentPassword ?? "", existing.passwordHash)
      if (!valid) {
        return Errors.validation([{ path: "currentPassword", message: "Current password is incorrect" }])
      }
      updateData.passwordHash = await hashPassword(newPassword)
    }

    const updated = await db.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: user.id },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          campusId: true,
          image: true,
          role: true,
          department: { select: { id: true, name: true } },
        },
      })

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: newPassword ? "user.password_changed" : "user.profile_updated",
          entity: "User",
          entityId: user.id,
          metadata: {
            updatedFields: Object.keys(updateData).filter((k) => k !== "passwordHash"),
          },
        },
      })

      return u
    })

    return apiSuccess(updated)
  })
}
