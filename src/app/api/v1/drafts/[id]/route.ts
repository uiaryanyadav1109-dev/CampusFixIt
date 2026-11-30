import { NextRequest } from "next/server"
import { Priority } from "@prisma/client"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, apiError, Errors, fromZodError } from "@/lib/api"
import { upsertDraftSchema } from "@/schemas/drafts"
import { computeDraftProgress } from "@/server/drafts"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { verifyStorageKeyOwner } from "@/lib/storage"

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    const { id } = await context.params

    const draft = await db.reportDraft.findUnique({
      where: { id },
      include: { attachments: { orderBy: { createdAt: "asc" } } },
    })

    if (!draft) {
      return Errors.notFound("Draft")
    }

    if (draft.userId !== user.id) {
      return Errors.forbidden()
    }

    return apiSuccess({
      ...draft,
      progress: computeDraftProgress(draft),
      attachments: draft.attachments.map((att) => ({
        ...att,
        url: `/api/v1/uploads/file?key=${encodeURIComponent(att.key)}`,
      })),
    })
  })
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    const { id } = await context.params
    const ip = getClientIp(request)
    const rl = checkRateLimit(`drafts-update:${user.id}:${ip}`, 120, 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many autosave requests.")
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = upsertDraftSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const existing = await db.reportDraft.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true, version: true },
    })

    if (!existing) {
      return Errors.notFound("Draft")
    }
    if (existing.userId !== user.id) {
      return Errors.forbidden()
    }
    if (existing.status !== "ACTIVE") {
      return Errors.conflict("Submitted or discarded drafts cannot be modified.")
    }

    const data = parsed.data
    if (data.expectedVersion !== undefined && data.expectedVersion !== existing.version) {
      return apiError(
        409,
        "VERSION_CONFLICT",
        "A newer version of this draft was saved from another session."
      )
    }

    if (data.attachments) {
      for (const att of data.attachments) {
        if (!verifyStorageKeyOwner(user.id, att.key)) {
          return Errors.forbidden()
        }
      }
    }

    const now = new Date()
    const updated = await db.$transaction(async (tx) => {
      if (data.attachments !== undefined) {
        await tx.draftAttachment.deleteMany({ where: { draftId: id } })
        if (data.attachments.length > 0) {
          await tx.draftAttachment.createMany({
            data: data.attachments.map((att) => ({
              draftId: id,
              key: att.key,
              filename: att.filename,
              mimeType: att.mimeType,
              sizeBytes: att.sizeBytes,
              uploadedById: user.id,
            })),
          })
        }
      }

      return tx.reportDraft.update({
        where: { id },
        data: {
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.categoryName !== undefined ? { categoryName: data.categoryName } : {}),
          ...(data.building !== undefined ? { building: data.building } : {}),
          ...(data.floor !== undefined ? { floor: data.floor } : {}),
          ...(data.room !== undefined ? { room: data.room } : {}),
          ...(data.locationDirections !== undefined
            ? { locationDirections: data.locationDirections }
            : {}),
          ...(data.facilityDetails !== undefined ? { facilityDetails: data.facilityDetails } : {}),
          ...(data.priority !== undefined ? { priority: data.priority as Priority } : {}),
          ...(data.currentStep !== undefined ? { currentStep: data.currentStep } : {}),
          ...(data.duplicateWarningReviewed !== undefined
            ? { duplicateWarningReviewed: data.duplicateWarningReviewed }
            : {}),
          lastAutosavedAt: now,
          version: { increment: 1 },
        },
        include: { attachments: { orderBy: { createdAt: "asc" } } },
      })
    })

    return apiSuccess({
      ...updated,
      progress: computeDraftProgress(updated),
      attachments: updated.attachments.map((att) => ({
        ...att,
        url: `/api/v1/uploads/file?key=${encodeURIComponent(att.key)}`,
      })),
    })
  })
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    const { id } = await context.params

    const existing = await db.reportDraft.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    })

    if (!existing) {
      return Errors.notFound("Draft")
    }
    if (existing.userId !== user.id) {
      return Errors.forbidden()
    }
    if (existing.status === "SUBMITTED") {
      return Errors.conflict("Submitted drafts cannot be deleted.")
    }

    await db.reportDraft.delete({ where: { id } })
    return apiSuccess({ deleted: true, id })
  })
}
