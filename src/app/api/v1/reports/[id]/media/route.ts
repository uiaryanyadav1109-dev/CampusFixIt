import { withAuth, fromZodError, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { attachMediaSchema } from '@/schemas/reports'
import { can } from '@/lib/permissions'

/**
 * POST /api/v1/reports/:id/media
 * Attaches an already-uploaded file key to a report.
 * - Kind 'BEFORE': reporter or admin
 * - Kind 'AFTER': assignee, admin, super admin (via can('report:upload_after'))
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
        select: { id: true, reporterId: true, assigneeId: true, departmentId: true },
      })

      if (!report) {
        return Errors.notFound('Report')
      }

      const { key, kind, mimeType, sizeBytes } = parsed.data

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
        const isAdmin = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
        if (!isOwner && !isAdmin) {
          return Errors.forbidden()
        }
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
