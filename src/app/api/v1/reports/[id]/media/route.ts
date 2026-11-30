import { withAuth, fromZodError, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { attachMediaSchema } from '@/schemas/reports'
import { can } from '@/lib/permissions'
import { getSafeLocalPath, verifyStorageKeyOwner } from '@/lib/storage'
import { MAX_REPORT_IMAGES } from '@/lib/file-validation'

/**
 * POST /api/v1/reports/:id/media
 * Attaches an already-uploaded file key to a report.
 * - Kind 'BEFORE': reporter or department admin
 * - Kind 'AFTER': assignee, department admin, super admin (via can('report:upload_after'))
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      const json = await request.json()
      const parsed = attachMediaSchema.safeParse(json)

      if (!parsed.success) {
        return fromZodError(parsed.error)
      }

      const report = await db.report.findFirst({
        where: { OR: [{ id }, { ticketNo: id }] },
        select: { id: true, status: true, reporterId: true, assigneeId: true, departmentId: true },
      })

      if (!report) {
        return Errors.notFound('Report')
      }

      if (report.status === 'CLOSED' || report.status === 'REJECTED') {
        return apiError(400, 'VALIDATION_ERROR', 'Cannot attach media to a closed or rejected report')
      }

      const { key, kind, mimeType, sizeBytes } = parsed.data

      try {
        getSafeLocalPath(key)
      } catch {
        return apiError(400, 'PATH_TRAVERSAL_DETECTED', 'Illegal path sequence in storage key')
      }

      if (user.role !== 'SUPER_ADMIN' && !verifyStorageKeyOwner(user.id, key)) {
        return Errors.forbidden()
      }

      const resource = {
        reporterId: report.reporterId,
        assigneeId: report.assigneeId,
        departmentId: report.departmentId,
      }

      if (kind === 'AFTER') {
        if (!can(user, 'report:upload_after', resource)) {
          return Errors.forbidden()
        }
      } else {
        const isOwner = user.id === report.reporterId
        const isDeptAdmin =
          user.role === 'SUPER_ADMIN' ||
          (user.role === 'ADMIN' && Boolean(user.departmentId && report.departmentId === user.departmentId))
        if (!isOwner && !isDeptAdmin) {
          return Errors.forbidden()
        }
      }

      const existingCount = await db.reportMedia.count({
        where: { reportId: report.id, kind },
      })
      if (existingCount >= MAX_REPORT_IMAGES) {
        return apiError(400, 'VALIDATION_ERROR', `Maximum ${MAX_REPORT_IMAGES} ${kind.toLowerCase()} photographs allowed per report`)
      }

      const media = await db.reportMedia.create({
        data: {
          reportId: report.id,
          key,
          kind,
          mimeType,
          sizeBytes,
          uploadedById: user.id,
        },
      })

      return apiCreated(media)
    } catch (err) {
      console.error('[POST /api/v1/reports/:id/media] error', err)
      return Errors.internal()
    }
  })
}
