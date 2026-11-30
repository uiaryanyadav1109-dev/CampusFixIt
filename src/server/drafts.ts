import { Priority } from "@prisma/client"
import { db } from "@/lib/db"
import { generateTicketNumber } from "@/server/ticket"
import { verifyStorageKeyOwner } from "@/lib/storage"
import type { SessionUser } from "@/lib/permissions"

export class DraftError extends Error {
  code: "NOT_FOUND" | "FORBIDDEN" | "VALIDATION_ERROR" | "CONFLICT"
  status: number

  constructor(
    code: "NOT_FOUND" | "FORBIDDEN" | "VALIDATION_ERROR" | "CONFLICT",
    message: string,
    status = 400
  ) {
    super(message)
    this.name = "DraftError"
    this.code = code
    this.status = status
  }
}

/**
 * Computes completion percentage (0..100) for a ReportDraft.
 */
export function computeDraftProgress(draft: {
  categoryId?: string | null
  categoryName?: string | null
  building?: string | null
  floor?: string | null
  room?: string | null
  description?: string | null
  attachments?: Array<unknown>
}): number {
  let score = 0
  if (draft.categoryId || draft.categoryName) score += 25
  if (draft.building && draft.floor && draft.room) score += 25
  if (draft.description && draft.description.trim().length >= 10) score += 30
  if (draft.attachments && draft.attachments.length > 0) score += 20
  return Math.min(100, score)
}

/**
 * Atomically converts an ACTIVE ReportDraft into an official Report.
 * Generates the official ticketNo only at submission and prevents duplicate submissions.
 */
export async function submitDraftToReport(draftId: string, user: SessionUser) {
  const existing = await db.reportDraft.findUnique({
    where: { id: draftId },
    include: { attachments: true },
  })

  if (!existing) {
    throw new DraftError("NOT_FOUND", "Draft not found.", 404)
  }

  if (existing.userId !== user.id) {
    throw new DraftError("FORBIDDEN", "You do not have permission to submit this draft.", 403)
  }

  if (existing.status === "SUBMITTED" && existing.submittedReportId) {
    throw new DraftError(
      "CONFLICT",
      "This draft has already been submitted as an official report.",
      409
    )
  }

  if (existing.status !== "ACTIVE") {
    throw new DraftError("CONFLICT", "This draft is no longer active.", 409)
  }

  const building = existing.building?.trim() || ""
  const floor = existing.floor?.trim() || ""
  const room = existing.room?.trim() || ""
  const description = existing.description?.trim() || ""
  const categoryKey = existing.categoryId?.trim() || existing.categoryName?.trim() || ""

  if (!categoryKey) {
    throw new DraftError("VALIDATION_ERROR", "Please select a damage category before submitting.", 400)
  }
  if (!building || !floor || !room) {
    throw new DraftError("VALIDATION_ERROR", "Building, floor, and room are required before submitting.", 400)
  }
  if (description.length < 10) {
    throw new DraftError("VALIDATION_ERROR", "Description must be at least 10 characters.", 400)
  }

  for (const att of existing.attachments) {
    if (!verifyStorageKeyOwner(user.id, att.key)) {
      throw new DraftError("FORBIDDEN", "One or more draft attachments are not owned by your account.", 403)
    }
  }

  const ticketNo = await generateTicketNumber()

  const report = await db.$transaction(async (tx) => {
    // Re-check status inside transaction for idempotency
    const lockedDraft = await tx.reportDraft.findUnique({
      where: { id: draftId },
      select: { status: true, submittedReportId: true },
    })

    if (!lockedDraft || lockedDraft.status !== "ACTIVE") {
      throw new DraftError("CONFLICT", "Draft was already submitted or discarded.", 409)
    }

    let category = await tx.category.findFirst({
      where: {
        OR: [
          { id: categoryKey },
          { name: { equals: categoryKey, mode: "insensitive" } },
        ],
      },
    })

    if (!category) {
      category = await tx.category.findFirst({ where: { isActive: true } })
      if (!category) {
        category = await tx.category.create({
          data: {
            name: categoryKey.startsWith("cat-") ? "General Maintenance" : categoryKey,
            defaultPriority: "NORMAL",
          },
        })
      }
    }

    let location = await tx.location.findFirst({
      where: { building, floor, room },
    })

    if (!location) {
      location = await tx.location.create({
        data: { building, floor, room },
      })
    }

    const parts = [description]
    if (existing.title?.trim()) {
      parts.unshift(existing.title.trim())
    }
    if (existing.facilityDetails?.trim()) {
      parts.push(`[Facility/Equipment: ${existing.facilityDetails.trim()}]`)
    }
    if (existing.locationDirections?.trim()) {
      parts.push(`[Location Notes: ${existing.locationDirections.trim()}]`)
    }
    const finalDescription = parts.join("\n\n")

    const createdReport = await tx.report.create({
      data: {
        ticketNo,
        reporterId: user.id,
        categoryId: category.id,
        locationId: location.id,
        departmentId: category.defaultDepartmentId || null,
        description: finalDescription,
        priority: (existing.priority as Priority) || category.defaultPriority || "NORMAL",
        status: "SUBMITTED",
        duplicateWarningReviewed: existing.duplicateWarningReviewed,
      },
      include: {
        category: true,
        location: true,
        department: true,
      },
    })

    await tx.statusHistory.create({
      data: {
        reportId: createdReport.id,
        fromStatus: null,
        toStatus: "SUBMITTED",
        changedById: user.id,
        note: "Report submitted from saved draft.",
      },
    })

    if (existing.attachments.length > 0) {
      await tx.reportMedia.createMany({
        data: existing.attachments.map((att) => ({
          reportId: createdReport.id,
          key: att.key,
          kind: "BEFORE",
          mimeType: att.mimeType,
          sizeBytes: att.sizeBytes,
          uploadedById: user.id,
        })),
      })
    }

    await tx.reportDraft.update({
      where: { id: draftId },
      data: {
        status: "SUBMITTED",
        submittedReportId: createdReport.id,
      },
    })

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "report.submitted_from_draft",
        entity: "Report",
        entityId: createdReport.id,
        metadata: {
          ticketNo: createdReport.ticketNo,
          draftId,
          duplicateWarningReviewed: existing.duplicateWarningReviewed,
        },
      },
    })

    return createdReport
  })

  return report
}
