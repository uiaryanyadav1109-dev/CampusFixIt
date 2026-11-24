import { describe, it, expect, vi, beforeEach } from 'vitest'
import { transitionReport, WorkflowError } from '@/server/workflow'
import { db } from '@/lib/db'
import type { SessionUser } from '@/lib/permissions'

// Mock db client
vi.mock('@/lib/db', () => ({
  db: {
    $transaction: vi.fn(),
    report: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    assignment: {
      create: vi.fn(),
    },
    statusHistory: {
      create: vi.fn(),
    },
    auditLog: {
      create: vi.fn(),
    },
  },
}))

describe('Workflow Transition Engine — transitionReport()', () => {
  const adminUser: SessionUser = {
    id: 'admin-1',
    name: 'Admin Priya',
    email: 'admin@college.edu',
    role: 'ADMIN',
    departmentId: 'dept-civil',
    isActive: true,
  }

  const staffUser: SessionUser = {
    id: 'staff-1',
    name: 'Staff Ramesh',
    email: 'staff@college.edu',
    role: 'STAFF',
    departmentId: 'dept-civil',
    isActive: true,
  }

  const reporterUser: SessionUser = {
    id: 'reporter-1',
    name: 'Student Aryan',
    email: 'student@college.edu',
    role: 'REPORTER',
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    // Make $transaction execute the callback with mock db
    vi.mocked(db.$transaction).mockImplementation(async (callback: any) => {
      return callback(db)
    })
  })

  it('rejects transitions on CLOSED or REJECTED reports', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-1',
      status: 'CLOSED',
      media: [],
    } as any)

    await expect(
      transitionReport({
        reportId: 'rep-1',
        toStatus: 'IN_PROGRESS',
        actor: adminUser,
      })
    ).rejects.toThrow(WorkflowError)
  })

  it('requires note when rejecting a SUBMITTED report', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-2',
      status: 'SUBMITTED',
      departmentId: 'dept-civil',
      media: [],
    } as any)

    await expect(
      transitionReport({
        reportId: 'rep-2',
        toStatus: 'REJECTED',
        actor: adminUser,
        note: '', // missing note
      })
    ).rejects.toThrow(/rejection reason is mandatory/i)
  })

  it('verifies a SUBMITTED report successfully when authorized', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-3',
      status: 'SUBMITTED',
      departmentId: 'dept-civil',
      priority: 'NORMAL',
      media: [],
    } as any)

    vi.mocked(db.report.update).mockResolvedValue({
      id: 'rep-3',
      status: 'VERIFIED',
      priority: 'HIGH',
    } as any)

    const result = await transitionReport({
      reportId: 'rep-3',
      toStatus: 'VERIFIED',
      actor: adminUser,
      priority: 'HIGH',
      note: 'Verified urgent',
    })

    expect(result.status).toBe('VERIFIED')
    expect(db.statusHistory.create).toHaveBeenCalled()
    expect(db.auditLog.create).toHaveBeenCalled()
  })

  it('requires an AFTER photo when transitioning IN_PROGRESS to RESOLVED', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-4',
      status: 'IN_PROGRESS',
      assigneeId: 'staff-1',
      departmentId: 'dept-civil',
      media: [{ id: 'm-1', kind: 'BEFORE' }], // only BEFORE photo
    } as any)

    await expect(
      transitionReport({
        reportId: 'rep-4',
        toStatus: 'RESOLVED',
        actor: staffUser,
      })
    ).rejects.toThrow(/at least one AFTER photograph is required/i)
  })

  it('successfully transitions to RESOLVED when AFTER photo exists', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-4',
      status: 'IN_PROGRESS',
      assigneeId: 'staff-1',
      departmentId: 'dept-civil',
      media: [{ id: 'm-2', kind: 'AFTER' }],
    } as any)

    vi.mocked(db.report.update).mockResolvedValue({
      id: 'rep-4',
      status: 'RESOLVED',
    } as any)

    const result = await transitionReport({
      reportId: 'rep-4',
      toStatus: 'RESOLVED',
      actor: staffUser,
      note: 'Replaced broken valve',
    })

    expect(result.status).toBe('RESOLVED')
    expect(db.report.update).toHaveBeenCalled()
  })

  it('reopens a RESOLVED report with mandatory note', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-5',
      status: 'RESOLVED',
      reporterId: 'reporter-1',
      departmentId: 'dept-civil',
      media: [],
    } as any)

    // Missing note throws
    await expect(
      transitionReport({
        reportId: 'rep-5',
        toStatus: 'IN_PROGRESS',
        actor: reporterUser,
        note: '',
      })
    ).rejects.toThrow(/note detailing why the report is being reopened is required/i)

    // With note succeeds
    vi.mocked(db.report.update).mockResolvedValue({
      id: 'rep-5',
      status: 'IN_PROGRESS',
    } as any)

    const reopened = await transitionReport({
      reportId: 'rep-5',
      toStatus: 'IN_PROGRESS',
      actor: reporterUser,
      note: 'Water still dripping under pipe',
    })

    expect(reopened.status).toBe('IN_PROGRESS')
  })

  it('blocks unauthorized users from transitions', async () => {
    vi.mocked(db.report.findUnique).mockResolvedValue({
      id: 'rep-6',
      status: 'SUBMITTED',
      departmentId: 'dept-civil',
      media: [],
    } as any)

    // Reporter cannot verify
    await expect(
      transitionReport({
        reportId: 'rep-6',
        toStatus: 'VERIFIED',
        actor: reporterUser,
      })
    ).rejects.toThrow(/only department administrators may verify/i)
  })
})
