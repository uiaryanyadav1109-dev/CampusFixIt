import { withAuth, fromZodError, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { addCommentSchema } from '@/schemas/reports'
import { can } from '@/lib/permissions'
import { notifyUsers } from '@/server/notifications'

/**
 * POST /api/v1/reports/:id/comments
 * Adds a comment to a report.
 * Only STAFF, ADMIN, SUPER_ADMIN may set isInternal: true.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      const json = await request.json()
      const parsed = addCommentSchema.safeParse(json)

      if (!parsed.success) {
        return fromZodError(parsed.error)
      }

      const report = await db.report.findFirst({
        where: { OR: [{ id }, { ticketNo: id }] },
        select: { id: true, ticketNo: true, reporterId: true, assigneeId: true, departmentId: true },
      })

      if (!report) {
        return Errors.notFound('Report')
      }

      const resource = {
        reporterId: report.reporterId,
        assigneeId: report.assigneeId,
        departmentId: report.departmentId,
      }

      if (!can(user, 'report:comment', resource)) {
        return Errors.forbidden()
      }

      let { body, isInternal } = parsed.data

      // Non-staff/admin cannot make internal comments
      if (isInternal && user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        isInternal = false
      }

      const comment = await db.comment.create({
        data: {
          reportId: report.id,
          userId: user.id,
          body,
          isInternal,
        },
        include: {
          user: { select: { id: true, name: true, role: true } },
        },
      })

      const recipients = isInternal ? [report.assigneeId] : [report.reporterId, report.assigneeId]
      await notifyUsers(recipients, user.id, (uid) => ({
        userId: uid,
        category: 'REPORT',
        type: 'REPORT_COMMENT',
        title: `New comment on ${report.ticketNo}`,
        message: body.slice(0, 140),
        entityType: 'Report',
        entityId: report.id,
        href: `/reports/${report.id}`,
      }))

      return apiCreated(comment)
    } catch (err) {
      console.error('[POST /api/v1/reports/:id/comments] error', err)
      return Errors.internal()
    }
  })
}
