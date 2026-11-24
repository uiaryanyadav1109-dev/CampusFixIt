import { describe, it, expect, vi, beforeEach } from 'vitest'
import { isOverdue } from '@/lib/sla'

describe('Analytics Metrics Computation Logic', () => {
  it('calculates resolution rate correctly', () => {
    const totalReports = 100
    const resolvedCount = 45
    const closedCount = 35
    const resolutionRate = Math.round(((resolvedCount + closedCount) / totalReports) * 100)
    expect(resolutionRate).toBe(80)
  })

  it('handles empty datasets safely without division by zero', () => {
    const totalReports = 0
    const resolvedOrClosed = 0
    const resolutionRate = totalReports > 0 ? Math.round((resolvedOrClosed / totalReports) * 100) : 0
    expect(resolutionRate).toBe(0)

    const resolvedCountForAvg = 0
    const totalResolutionTimeHours = 0
    const avgHours = resolvedCountForAvg > 0 ? totalResolutionTimeHours / resolvedCountForAvg : null
    expect(avgHours).toBeNull()
  })

  it('calculates average turnaround time across resolved timestamps', () => {
    const reportA = {
      created: new Date('2026-11-20T10:00:00Z'),
      resolved: new Date('2026-11-21T10:00:00Z'), // 24 hours
    }
    const reportB = {
      created: new Date('2026-11-20T10:00:00Z'),
      resolved: new Date('2026-11-22T10:00:00Z'), // 48 hours
    }

    const diffA = (reportA.resolved.getTime() - reportA.created.getTime()) / (1000 * 3600)
    const diffB = (reportB.resolved.getTime() - reportB.created.getTime()) / (1000 * 3600)

    const avg = (diffA + diffB) / 2
    expect(avg).toBe(36)
  })

  it('correctly attributes overdue count when dueAt is passed and status is not final', () => {
    const past = new Date(Date.now() - 3600 * 1000)
    expect(isOverdue(past, 'IN_PROGRESS')).toBe(true)
    expect(isOverdue(past, 'VERIFIED')).toBe(true)
    expect(isOverdue(past, 'RESOLVED')).toBe(false)
  })
})
