import { NextRequest } from "next/server"
import { Priority } from "@prisma/client"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, apiCreated, apiError, fromZodError } from "@/lib/api"
import { upsertDraftSchema } from "@/schemas/drafts"
import { computeDraftProgress } from "@/server/drafts"
import { checkRateLimit, getClientIp } from "@/lib/rate-limit"
import { verifyStorageKeyOwner } from "@/lib/storage"

export async function GET() {
  return withAuth(async (user) => {
    const drafts = await db.reportDraft.findMany({
      where: {
        userId: user.id,
        status: "ACTIVE",
      },
      orderBy: { updatedAt: "desc" },
      include: {
        attachments: {
          orderBy: { createdAt: "asc" },
        },
      },
    })

    const items = drafts.map((d) => ({
      ...d,
      progress: computeDraftProgress(d),
      attachments: d.attachments.map((att) => ({
        ...att,
        url: `/api/v1/uploads/file?key=${encodeURIComponent(att.key)}`,
      })),
    }))

    return apiSuccess({ items })
  })
}

export async function POST(request: NextRequest) {
  return withAuth(async (user) => {
    const ip = getClientIp(request)
    const rl = checkRateLimit(`drafts-create:${user.id}:${ip}`, 30, 60 * 1000)
    if (!rl.allowed) {
      return apiError(429, "RATE_LIMITED", "Too many draft requests. Please slow down.")
    }

    let body: unknown = {}
    try {
      const text = await request.text()
      if (text) body = JSON.parse(text)
    } catch {
      return apiError(400, "VALIDATION_ERROR", "Invalid JSON payload")
    }

    const parsed = upsertDraftSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const data = parsed.data
    if (data.attachments) {
      for (const att of data.attachments) {
        if (!verifyStorageKeyOwner(user.id, att.key)) {
          return apiError(403, "FORBIDDEN", "Attachment key does not belong to current user.")
        }
      }
    }

    const now = new Date()
    const draft = await db.reportDraft.create({
      data: {
        userId: user.id,
        title: data.title ?? null,
        description: data.description ?? null,
        categoryId: data.categoryId ?? null,
        categoryName: data.categoryName ?? null,
        building: data.building ?? null,
        floor: data.floor ?? null,
        room: data.room ?? null,
        locationDirections: data.locationDirections ?? null,
        facilityDetails: data.facilityDetails ?? null,
        priority: (data.priority as Priority) ?? "NORMAL",
        currentStep: data.currentStep ?? 1,
        duplicateWarningReviewed: data.duplicateWarningReviewed ?? false,
        lastAutosavedAt: now,
        attachments: data.attachments?.length
          ? {
              create: data.attachments.map((att) => ({
                key: att.key,
                filename: att.filename,
                mimeType: att.mimeType,
                sizeBytes: att.sizeBytes,
                uploadedById: user.id,
              })),
            }
          : undefined,
      },
      include: { attachments: true },
    })

    return apiCreated({
      ...draft,
      progress: computeDraftProgress(draft),
      attachments: draft.attachments.map((att) => ({
        ...att,
        url: `/api/v1/uploads/file?key=${encodeURIComponent(att.key)}`,
      })),
    })
  })
}
