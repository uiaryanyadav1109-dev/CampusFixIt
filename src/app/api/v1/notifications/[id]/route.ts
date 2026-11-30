import { NextRequest } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, apiError, Errors, fromZodError } from "@/lib/api"

const patchItemSchema = z.object({
  read: z.boolean(),
})

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    const { id } = await context.params

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = patchItemSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const existing = await db.notification.findUnique({
      where: { id },
      select: { id: true, userId: true },
    })

    if (!existing) return Errors.notFound("Notification")
    if (existing.userId !== user.id) return Errors.forbidden()

    const updated = await db.notification.update({
      where: { id },
      data: { readAt: parsed.data.read ? new Date() : null },
    })

    return apiSuccess(updated)
  })
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    const { id } = await context.params

    const existing = await db.notification.findUnique({
      where: { id },
      select: { id: true, userId: true },
    })

    if (!existing) return Errors.notFound("Notification")
    if (existing.userId !== user.id) return Errors.forbidden()

    await db.notification.delete({ where: { id } })
    return apiSuccess({ deleted: true, id })
  })
}
