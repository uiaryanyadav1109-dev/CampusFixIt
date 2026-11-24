/**
 * src/lib/sla.ts
 *
 * Priority and SLA calculations as defined in docs/WORKFLOW.md.
 *
 * SLA Defaults:
 * - CRITICAL: 2h first response, 24h target resolution
 * - HIGH:     1 working day first response, 3 working days target resolution
 * - NORMAL:   1 working day first response, 5 working days target resolution
 * - LOW:      3 working days first response, 10 working days target resolution
 *
 * Working days: Monday to Saturday (Mon-Sat, 6 days/week) excluding holidays.
 */

export type Priority = 'CRITICAL' | 'HIGH' | 'NORMAL' | 'LOW'

export interface SLADefinition {
  firstResponseHours: number // clock hours or converted working days
  targetResolutionHours: number
  targetResolutionDays: number
}

export const SLA_DEFAULTS: Record<Priority, SLADefinition> = {
  CRITICAL: {
    firstResponseHours: 2,
    targetResolutionHours: 24, // 24 clock hours
    targetResolutionDays: 1,
  },
  HIGH: {
    firstResponseHours: 24,
    targetResolutionHours: 72,
    targetResolutionDays: 3, // 3 working days
  },
  NORMAL: {
    firstResponseHours: 24,
    targetResolutionHours: 120,
    targetResolutionDays: 5, // 5 working days
  },
  LOW: {
    firstResponseHours: 72,
    targetResolutionHours: 240,
    targetResolutionDays: 10, // 10 working days
  },
}

/**
 * Calculates dueAt given a start date and priority.
 * For CRITICAL, adds 24 continuous hours.
 * For HIGH, NORMAL, LOW, adds target working days (Mon-Sat).
 */
export function calculateDueAt(from: Date = new Date(), priority: Priority = 'NORMAL'): Date {
  const sla = SLA_DEFAULTS[priority] ?? SLA_DEFAULTS.NORMAL
  const due = new Date(from.getTime())

  if (priority === 'CRITICAL') {
    due.setHours(due.getHours() + sla.targetResolutionHours)
    return due
  }

  // Add working days (Monday to Saturday, Sunday skipped)
  let daysAdded = 0
  while (daysAdded < sla.targetResolutionDays) {
    due.setDate(due.getDate() + 1)
    const dayOfWeek = due.getDay() // 0 = Sunday
    if (dayOfWeek !== 0) {
      daysAdded++
    }
  }

  return due
}

/**
 * Checks if a report is overdue.
 * A report is overdue if dueAt < now and status is not final or resolved.
 */
export function isOverdue(dueAt: Date | null | undefined, status: string): boolean {
  if (!dueAt) return false
  if (['RESOLVED', 'CLOSED', 'REJECTED'].includes(status)) return false
  return new Date() > new Date(dueAt)
}
