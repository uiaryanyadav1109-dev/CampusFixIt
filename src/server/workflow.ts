/**
 * src/server/workflow.ts
 *
 * THE SINGLE SOURCE OF TRUTH for report lifecycle & status transitions.
 * All status changes go through transitionReport(). Never update Report.status elsewhere.
 *
 * Enforces legal transitions defined in docs/WORKFLOW.md:
 * - SUBMITTED -> VERIFIED (ADMIN, SUPER_ADMIN)
 * - SUBMITTED -> REJECTED (ADMIN, SUPER_ADMIN) [note required]
 * - VERIFIED -> ASSIGNED (ADMIN, SUPER_ADMIN) [assigneeId required, sets dueAt]
 * - ASSIGNED -> ASSIGNED (ADMIN, SUPER_ADMIN) [reassign, new assigneeId required]
 * - ASSIGNED -> IN_PROGRESS (Assignee, ADMIN, SUPER_ADMIN)
 * - IN_PROGRESS -> RESOLVED (Assignee, ADMIN, SUPER_ADMIN) [requires at least 1 AFTER photo, sets resolvedAt]
 * - RESOLVED -> CLOSED (Reporter, system, ADMIN, SUPER_ADMIN) [sets closedAt]
 * - RESOLVED -> IN_PROGRESS (Reporter own report, ADMIN, SUPER_ADMIN) [reopen, note required, clears resolvedAt]
 *
 * In ONE database transaction:
 * 1. Validates actor role, scope, previous status and required arguments.
 * 2. Updates Report (status, assigneeId, priority, dueAt, resolvedAt, closedAt).
 * 3. Records Assignment row if reassigned/assigned.
 * 4. Inserts StatusHistory row.
 * 5. Inserts AuditLog row.
 */

import { db } from '@/lib/db'
import { can, type SessionUser } from '@/lib/permissions'
import { calculateDueAt, type Priority } from '@/lib/sla'
import { sendNotificationEmail } from '@/lib/email'
import { env } from '@/lib/env'
import type { NotificationEventType } from '@/lib/email/templates'
import { notifyReportTransition } from '@/server/notifications'

export type ReportStatus =
  | 'SUBMITTED'
  | 'VERIFIED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REJECTED'

export interface TransitionInput {
  reportId: string
  toStatus: ReportStatus
  actor: SessionUser | null // null indicates system/cron
  note?: string
  assigneeId?: string
  priority?: Priority
}

export class WorkflowError extends Error {
  code: 'INVALID_TRANSITION' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR'
  status: number

  constructor(
    code: 'INVALID_TRANSITION' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR',
    message: string,
    status = 409
  ) {
    super(message)
    this.name = 'WorkflowError'
    this.code = code
    this.status = status
  }
}

/**
 * Validates and executes a report status transition atomically.
 */
export async function transitionReport(input: TransitionInput) {
  const { reportId, toStatus, actor, note, assigneeId, priority } = input
  let priorStatus: ReportStatus | string = 'SUBMITTED'

  const result = await db.$transaction(async (tx) => {
    // 1. Fetch current report state with media
    const report = await tx.report.findUnique({
      where: { id: reportId },
      include: {
        media: true,
        assignee: { select: { id: true, name: true, email: true } },
      },
    })

    if (!report) {
      throw new WorkflowError('NOT_FOUND', `Report with ID ${reportId} not found`, 404)
    }

    const fromStatus = report.status as ReportStatus
    priorStatus = fromStatus

    // 2. Validate final statuses
    if (fromStatus === 'CLOSED' || fromStatus === 'REJECTED') {
      throw new WorkflowError(
        'INVALID_TRANSITION',
        `Cannot change status of a ${fromStatus} report. Closed and rejected reports are final.`
      )
    }

    // 3. System actor validation (only allowed for auto-closing RESOLVED reports)
    if (!actor) {
      if (fromStatus === 'RESOLVED' && toStatus === 'CLOSED') {
        const closedAt = new Date()
        const updated = await tx.report.update({
          where: { id: reportId },
          data: { status: 'CLOSED', closedAt },
          include: {
            category: true,
            location: true,
            department: true,
            assignee: { select: { id: true, name: true, email: true, role: true } },
            reporter: { select: { id: true, name: true, email: true } },
            media: true,
          },
        })

        await tx.statusHistory.create({
          data: {
            reportId,
            fromStatus,
            toStatus: 'CLOSED',
            changedById: null,
            note: note || 'Automatically closed by system after 48 hours in resolved status',
          },
        })

        await tx.auditLog.create({
          data: {
            actorId: null,
            action: 'report.status_change',
            entity: 'Report',
            entityId: reportId,
            metadata: { fromStatus, toStatus: 'CLOSED', system: true },
          },
        })

        return updated
      }
      throw new WorkflowError('FORBIDDEN', 'System action not permitted for this transition', 403)
    }

    // 4. Validate user permissions & transitions
    const resource = {
      reporterId: report.reporterId,
      assigneeId: report.assigneeId,
      departmentId: report.departmentId,
    }

    let nextAssigneeId = report.assigneeId
    let nextPriority = report.priority
    let nextDueAt = report.dueAt
    let nextResolvedAt = report.resolvedAt
    let nextClosedAt = report.closedAt

    // Transition rules as defined in docs/WORKFLOW.md
    if (fromStatus === 'SUBMITTED' && toStatus === 'VERIFIED') {
      if (!can(actor, 'report:verify', resource)) {
        throw new WorkflowError('FORBIDDEN', 'Only department administrators may verify reports', 403)
      }
      if (priority) {
        nextPriority = priority
      }
    } else if (fromStatus === 'SUBMITTED' && toStatus === 'REJECTED') {
      if (!can(actor, 'report:reject', resource)) {
        throw new WorkflowError('FORBIDDEN', 'Only department administrators may reject reports', 403)
      }
      if (!note || note.trim().length === 0) {
        throw new WorkflowError(
          'VALIDATION_ERROR',
          'A rejection reason is mandatory when rejecting a report',
          400
        )
      }
    } else if ((fromStatus === 'VERIFIED' && toStatus === 'ASSIGNED') || (fromStatus === 'ASSIGNED' && toStatus === 'ASSIGNED')) {
      if (!can(actor, 'report:assign', resource)) {
        throw new WorkflowError('FORBIDDEN', 'Only department administrators may assign or reassign reports', 403)
      }
      if (!assigneeId) {
        throw new WorkflowError(
          'VALIDATION_ERROR',
          'assigneeId is required when assigning or reassigning a report',
          400
        )
      }

      // Verify the target assignee is an active staff user (and belongs to report's department for dept admins)
      const targetUser = await tx.user.findUnique({
        where: { id: assigneeId },
        select: { id: true, role: true, departmentId: true, isActive: true },
      })
      if (!targetUser || !targetUser.isActive || (targetUser.role !== 'STAFF' && targetUser.role !== 'ADMIN' && targetUser.role !== 'SUPER_ADMIN')) {
        throw new WorkflowError(
          'VALIDATION_ERROR',
          'The specified assignee is not an active maintenance staff or admin member',
          400
        )
      }
      if (
        actor.role !== 'SUPER_ADMIN' &&
        targetUser.role === 'STAFF' &&
        targetUser.departmentId !== report.departmentId
      ) {
        throw new WorkflowError(
          'FORBIDDEN',
          'Cannot assign a staff member from another department',
          403
        )
      }

      nextAssigneeId = targetUser.id
      nextDueAt = calculateDueAt(new Date(), nextPriority as Priority)

      // Create Assignment record
      await tx.assignment.create({
        data: {
          reportId,
          assigneeId: targetUser.id,
          assignedById: actor.id,
          dueAt: nextDueAt,
        },
      })
    } else if (fromStatus === 'ASSIGNED' && toStatus === 'IN_PROGRESS') {
      // Assignee, ADMIN, SUPER_ADMIN
      if (!can(actor, 'report:status_update', resource)) {
        throw new WorkflowError('FORBIDDEN', 'You do not have permission to start work on this report', 403)
      }
    } else if (fromStatus === 'IN_PROGRESS' && toStatus === 'RESOLVED') {
      // Assignee, ADMIN, SUPER_ADMIN
      if (!can(actor, 'report:status_update', resource)) {
        throw new WorkflowError('FORBIDDEN', 'You do not have permission to resolve this report', 403)
      }

      // Must have at least one AFTER photo attached
      const afterPhotos = report.media.filter((m) => m.kind === 'AFTER')
      if (afterPhotos.length === 0) {
        throw new WorkflowError(
          'VALIDATION_ERROR',
          'At least one AFTER photograph is required before marking a report as RESOLVED',
          400
        )
      }

      nextResolvedAt = new Date()
    } else if (fromStatus === 'RESOLVED' && toStatus === 'CLOSED') {
      // Reporter (confirm resolution), department ADMIN, SUPER_ADMIN
      if (!can(actor, 'report:close', resource)) {
        throw new WorkflowError('FORBIDDEN', 'Only the reporter or administrator may close a resolved report', 403)
      }

      nextClosedAt = new Date()
    } else if (fromStatus === 'RESOLVED' && toStatus === 'IN_PROGRESS') {
      // Reopen: Reporter (own report), ADMIN, SUPER_ADMIN
      if (!can(actor, 'report:reopen', resource)) {
        throw new WorkflowError('FORBIDDEN', 'You do not have permission to reopen this report', 403)
      }
      if (!note || note.trim().length === 0) {
        throw new WorkflowError(
          'VALIDATION_ERROR',
          'A note detailing why the report is being reopened is required',
          400
        )
      }

      nextResolvedAt = null // clear resolvedAt on reopen
    } else {
      throw new WorkflowError(
        'INVALID_TRANSITION',
        `Invalid status transition from ${fromStatus} to ${toStatus}. Transition not allowed by workflow specification.`
      )
    }

    // 5. Update Report record
    const updatedReport = await tx.report.update({
      where: { id: reportId },
      data: {
        status: toStatus,
        priority: nextPriority,
        assigneeId: nextAssigneeId,
        dueAt: nextDueAt,
        resolvedAt: nextResolvedAt,
        closedAt: nextClosedAt,
      },
      include: {
        category: true,
        location: true,
        department: true,
        assignee: { select: { id: true, name: true, email: true, role: true } },
        reporter: { select: { id: true, name: true, email: true } },
        media: true,
      },
    })

    // 6. Record StatusHistory
    await tx.statusHistory.create({
      data: {
        reportId,
        fromStatus,
        toStatus,
        changedById: actor.id,
        note: note ? note.trim() : null,
      },
    })

    // 7. Record AuditLog
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: 'report.status_change',
        entity: 'Report',
        entityId: reportId,
        metadata: {
          fromStatus,
          toStatus,
          assigneeId: nextAssigneeId,
          priority: nextPriority,
          note: note ? note.trim() : null,
        },
      },
    })

    return updatedReport
  })

  // 8. Post-transaction Email Notifications (Rule: Never rollback or block transition on email failure)
  try {
    const appUrl = env.APP_URL || 'http://localhost:3000'
    const reportUrl = `${appUrl}/reports/${result.id}`
    const timestampStr = new Date().toLocaleString('en-US', { timeZone: 'UTC', dateStyle: 'medium', timeStyle: 'short' }) + ' UTC'

    let eventType: NotificationEventType | null = null
    const recipients: string[] = []

    if (toStatus === 'VERIFIED') eventType = 'REPORT_VERIFIED'
    else if (toStatus === 'REJECTED') eventType = 'REPORT_REJECTED'
    else if (toStatus === 'ASSIGNED') eventType = 'STAFF_ASSIGNED'
    else if (toStatus === 'IN_PROGRESS') {
      eventType = priorStatus === 'RESOLVED' ? 'REPORT_REOPENED' : 'WORK_STARTED'
    } else if (toStatus === 'RESOLVED') eventType = 'REPORT_RESOLVED'
    else if (toStatus === 'CLOSED') eventType = 'REPORT_CLOSED'

    if (eventType) {
      const commonData = {
        ticketNo: result.ticketNo,
        title: result.category?.name || 'Property Damage',
        status: toStatus,
        actorName: actor?.name || 'Estates Operations',
        note: note || undefined,
        priority: result.priority,
        location: `${result.location?.building || ''} ${result.location?.room || ''}`.trim() || undefined,
        reportUrl,
        timestamp: timestampStr,
      }

      if (result.reporter?.email) {
        await sendNotificationEmail({
          to: result.reporter.email,
          event: eventType,
          data: {
            ...commonData,
            recipientName: result.reporter.name || 'Campus Resident',
          },
        }).catch((err) => console.warn('[workflow] Non-fatal reporter notification error:', err))
      }

      if (
        (toStatus === 'ASSIGNED' || eventType === 'REPORT_REOPENED') &&
        result.assignee?.email &&
        result.assignee.email !== result.reporter?.email
      ) {
        await sendNotificationEmail({
          to: result.assignee.email,
          event: eventType,
          data: {
            ...commonData,
            recipientName: result.assignee.name || 'Maintenance Staff',
          },
        }).catch((err) => console.warn('[workflow] Non-fatal assignee notification error:', err))
      }
    }
  } catch (emailErr) {
    console.warn('[workflow] Post-transition notification dispatch caught:', emailErr)
  }

  await notifyReportTransition({
    reportId: result.id,
    ticketNo: result.ticketNo,
    toStatus,
    actorId: actor?.id ?? null,
    reporterId: result.reporterId,
    assigneeId: result.assigneeId,
    note: note || undefined,
  })

  return result
}
