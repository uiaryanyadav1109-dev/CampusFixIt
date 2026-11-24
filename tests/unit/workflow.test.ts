import { describe, it, expect, vi, beforeEach } from 'vitest'
import { calculateDueAt, isOverdue } from '@/lib/sla'
import { transitionReportSchema } from '@/schemas/reports'

describe('SLA Engine & Due Date Calculations', () => {
  it('calculates CRITICAL priority SLA as 24 continuous hours', () => {
    const start = new Date('2026-11-24T10:00:00Z')
    const due = calculateDueAt(start, 'CRITICAL')
    expect(due.getTime() - start.getTime()).toBe(24 * 60 * 60 * 1000)
  })

  it('calculates NORMAL priority SLA as 5 working days excluding Sunday', () => {
    // Wednesday Nov 25, 2026 -> +5 working days (Thu, Fri, Sat, Mon, Tue)
    const start = new Date('2026-11-25T10:00:00Z')
    const due = calculateDueAt(start, 'NORMAL')
    // Sunday Nov 29 skipped, so 6 calendar days elapsed
    const calendarDays = Math.round((due.getTime() - start.getTime()) / (24 * 60 * 60 * 1000))
    expect(calendarDays).toBe(6)
    expect(due.getUTCDay()).not.toBe(0) // never Sunday
  })

  it('accurately identifies overdue tasks', () => {
    const past = new Date(Date.now() - 3600 * 1000)
    const future = new Date(Date.now() + 3600 * 1000)

    expect(isOverdue(past, 'IN_PROGRESS')).toBe(true)
    expect(isOverdue(past, 'ASSIGNED')).toBe(true)
    expect(isOverdue(future, 'IN_PROGRESS')).toBe(false)
    // Resolved, Closed, Rejected are never overdue
    expect(isOverdue(past, 'RESOLVED')).toBe(false)
    expect(isOverdue(past, 'CLOSED')).toBe(false)
    expect(isOverdue(past, 'REJECTED')).toBe(false)
  })
})

describe('Workflow Transition Schema Validation', () => {
  it('validates legal toStatus values', () => {
    const valid = transitionReportSchema.safeParse({ toStatus: 'VERIFIED' })
    expect(valid.success).toBe(true)
  })

  it('rejects illegal status values', () => {
    const invalid = transitionReportSchema.safeParse({ toStatus: 'SOMETHING_ELSE' })
    expect(invalid.success).toBe(false)
  })

  it('allows optional note, assigneeId, and priority', () => {
    const full = transitionReportSchema.safeParse({
      toStatus: 'ASSIGNED',
      note: 'Assigned to plumber',
      assigneeId: 'staff-uuid-1',
      priority: 'HIGH',
    })
    expect(full.success).toBe(true)
    if (full.success) {
      expect(full.data.toStatus).toBe('ASSIGNED')
      expect(full.data.assigneeId).toBe('staff-uuid-1')
      expect(full.data.priority).toBe('HIGH')
    }
  })
})
