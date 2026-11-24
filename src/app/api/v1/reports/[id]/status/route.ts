import { withAuth, fromZodError, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { transitionReportSchema } from '@/schemas/reports'
import { transitionReport, WorkflowError } from '@/server/workflow'

/**
 * PATCH /api/v1/reports/:id/status
 * Dispatches an atomic status transition through the server workflow engine.
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      const { id } = await params
      const json = await request.json()
      const parsed = transitionReportSchema.safeParse(json)

      if (!parsed.success) {
        return fromZodError(parsed.error)
      }

      // Find real UUID if ticketNo was passed
      const targetReport = await db.report.findFirst({
        where: {
          OR: [{ id }, { ticketNo: id }],
        },
        select: { id: true },
      })

      if (!targetReport) {
        return Errors.notFound('Report')
      }

      const { toStatus, note, assigneeId, priority } = parsed.data

      const updated = await transitionReport({
        reportId: targetReport.id,
        toStatus,
        actor: user,
        note,
        assigneeId,
        priority,
      })

      return apiSuccess(updated)
    } catch (err) {
      if (err instanceof WorkflowError) {
        return apiError(err.status, err.code, err.message)
      }
      console.error('[PATCH /api/v1/reports/:id/status] error', err)
      return Errors.internal()
    }
  })
}
