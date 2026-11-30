import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { can } from '@/lib/permissions'
import { getSignedDownloadUrl } from '@/lib/storage'

/**
 * GET /api/v1/reports/:id
 * Fetches single report with media (signed URLs), comments, history, and assignments.
 * Scoped access: reporter (own report), assignee, ADMIN (own dept), SUPER_ADMIN.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params

      const report = await db.report.findFirst({
        where: {
          OR: [{ id }, { ticketNo: id }],
        },
        include: {
          category: true,
          location: true,
          department: true,
          reporter: { select: { id: true, name: true, email: true, campusId: true } },
          assignee: { select: { id: true, name: true, email: true, role: true } },
          media: { orderBy: { createdAt: 'asc' } },
          history: {
            orderBy: { createdAt: 'desc' },
            include: { changedBy: { select: { id: true, name: true, role: true } } },
          },
          assignments: {
            orderBy: { createdAt: 'desc' },
            include: {
              assignee: { select: { id: true, name: true, email: true } },
              assignedBy: { select: { id: true, name: true } },
            },
          },
          comments: {
            orderBy: { createdAt: 'asc' },
            include: { user: { select: { id: true, name: true, role: true } } },
          },
        },
      })

      if (!report) {
        return Errors.notFound('Report')
      }

      // Check access permission
      const resource = {
        reporterId: report.reporterId,
        assigneeId: report.assigneeId,
        departmentId: report.departmentId,
      }

      const isOwner = user.id === report.reporterId
      const isAssignee = user.id === report.assigneeId
      const canViewAll = can(user, 'report:view_all', resource)

      if (!isOwner && !isAssignee && !canViewAll) {
        return Errors.notFound('Report') // Return 404 to avoid leaking existence
      }

      // Sign media URLs
      const signedMedia = await Promise.all(
        report.media.map(async (m) => {
          let url = ''
          try {
            url = await getSignedDownloadUrl(m.key) // 10 minutes expiry
          } catch {
            url = ''
          }
          return {
            id: m.id,
            key: m.key,
            kind: m.kind,
            mimeType: m.mimeType,
            sizeBytes: m.sizeBytes,
            createdAt: m.createdAt,
            url,
          }
        })
      )

      // Filter internal comments (only staff and admins can see internal comments)
      const isStaffOrAdmin = user.role === 'STAFF' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
      const shouldRedactReporter = report.isAnonymous && !isOwner && user.role !== 'SUPER_ADMIN'

      const visibleComments = report.comments
        .filter((c) => !c.isInternal || isStaffOrAdmin)
        .map((c) =>
          shouldRedactReporter && c.userId === report.reporterId
            ? { ...c, userId: 'anonymous', user: { id: 'anonymous', name: 'Anonymous Reporter', role: c.user.role } }
            : c
        )

      return apiSuccess({
        ...report,
        reporterId: shouldRedactReporter ? 'anonymous' : report.reporterId,
        reporter: shouldRedactReporter
          ? { id: 'anonymous', name: 'Anonymous Reporter', email: null, campusId: null }
          : report.reporter,
        media: signedMedia,
        comments: visibleComments,
      })
    } catch (err) {
      console.error('[GET /api/v1/reports/:id] error', err)
      return Errors.internal()
    }
  })
}

/**
 * PATCH /api/v1/reports/:id
 * Admin priority change while report is not in final/resolved status.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      const json = await request.json()

      const report = await db.report.findFirst({
        where: { OR: [{ id }, { ticketNo: id }] },
      })

      if (!report) {
        return Errors.notFound('Report')
      }

      const resource = {
        departmentId: report.departmentId,
      }

      if (!can(user, 'report:prioritise', resource)) {
        return Errors.forbidden()
      }

      if (['RESOLVED', 'CLOSED', 'REJECTED'].includes(report.status)) {
        return apiError(409, 'INVALID_TRANSITION', 'Priority cannot be changed after resolution or closure')
      }

      if (!json.priority || !['CRITICAL', 'HIGH', 'NORMAL', 'LOW'].includes(json.priority)) {
        return apiError(400, 'VALIDATION_ERROR', 'Valid priority is required')
      }

      const updated = await db.report.update({
        where: { id: report.id },
        data: { priority: json.priority },
      })

      await db.auditLog.create({
        data: {
          actorId: user.id,
          action: 'report.priority_updated',
          entity: 'Report',
          entityId: report.id,
          metadata: { from: report.priority, to: json.priority },
        },
      })

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/reports/:id] error', err)
      return Errors.internal()
    }
  })
}
