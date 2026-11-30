import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from '@/app/api/cron/auto-close/route'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import { transitionReport } from '@/server/workflow'

vi.mock('@/server/workflow', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/server/workflow')>()
  return {
    ...actual,
    transitionReport: vi.fn(),
  }
})

describe('T-028: Automatic Ticket Closure Cron (/api/cron/auto-close)', () => {
  const testSecret = env.CRON_SECRET || 'dev-cron-secret'

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects unauthorized invocation without CRON_SECRET with 401', async () => {
    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error.code).toBe('UNAUTHENTICATED')
  })

  it('rejects invocation with incorrect CRON_SECRET with 401', async () => {
    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
      headers: {
        authorization: 'Bearer wrong-secret',
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  it('accepts authorization via Bearer token and x-cron-secret header', async () => {
    vi.spyOn(db.report, 'findMany').mockResolvedValueOnce([])

    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${testSecret}`,
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.summary.scanned).toBe(0)
  })

  it('closes resolved reports older than 48 hours via workflow engine', async () => {
    const olderThan48Hours = new Date(Date.now() - 50 * 60 * 60 * 1000)

    const mockCandidates = [
      {
        id: 'report-1',
        ticketNo: 'CPD-2026-00001',
        status: 'RESOLVED',
        resolvedAt: olderThan48Hours,
      },
    ]

    vi.spyOn(db.report, 'findMany').mockResolvedValueOnce(mockCandidates as any)
    vi.mocked(transitionReport).mockResolvedValueOnce({ id: 'report-1' } as any)

    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
      headers: {
        'x-cron-secret': testSecret,
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.summary.scanned).toBe(1)
    expect(body.summary.closed).toBe(1)
    expect(body.summary.skipped).toBe(0)
    expect(body.summary.failed).toBe(0)

    expect(transitionReport).toHaveBeenCalledWith({
      reportId: 'report-1',
      toStatus: 'CLOSED',
      actor: null,
      note: 'Automatically closed by system after 48 hours in resolved status',
    })
  })

  it('skips reports resolved less than 48 hours ago', async () => {
    const youngerThan48Hours = new Date(Date.now() - 24 * 60 * 60 * 1000)

    const mockCandidates = [
      {
        id: 'report-2',
        ticketNo: 'CPD-2026-00002',
        status: 'RESOLVED',
        resolvedAt: youngerThan48Hours,
      },
    ]

    vi.spyOn(db.report, 'findMany').mockResolvedValueOnce(mockCandidates as any)

    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${testSecret}`,
      },
    })

    const res = await POST(req)
    const body = await res.json()

    expect(body.summary.scanned).toBe(1)
    expect(body.summary.closed).toBe(0)
    expect(body.summary.skipped).toBe(1)
    expect(transitionReport).not.toHaveBeenCalled()
  })

  it('skips reports whose status is no longer RESOLVED (e.g. reopened to IN_PROGRESS)', async () => {
    const mockCandidates = [
      {
        id: 'report-3',
        ticketNo: 'CPD-2026-00003',
        status: 'IN_PROGRESS',
        resolvedAt: new Date(Date.now() - 60 * 60 * 60 * 1000),
      },
    ]

    vi.spyOn(db.report, 'findMany').mockResolvedValueOnce(mockCandidates as any)

    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${testSecret}`,
      },
    })

    const res = await POST(req)
    const body = await res.json()

    expect(body.summary.closed).toBe(0)
    expect(body.summary.skipped).toBe(1)
    expect(transitionReport).not.toHaveBeenCalled()
  })

  it('handles database or transition failures gracefully and reports failed metrics', async () => {
    const olderThan48Hours = new Date(Date.now() - 72 * 60 * 60 * 1000)

    const mockCandidates = [
      {
        id: 'report-4',
        ticketNo: 'CPD-2026-00004',
        status: 'RESOLVED',
        resolvedAt: olderThan48Hours,
      },
    ]

    vi.spyOn(db.report, 'findMany').mockResolvedValueOnce(mockCandidates as any)
    vi.mocked(transitionReport).mockRejectedValueOnce(new Error('DB transaction locked'))

    const req = new Request('http://localhost:3000/api/cron/auto-close', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${testSecret}`,
      },
    })

    const res = await POST(req)
    expect(res.status).toBe(200)
    const body = await res.json()

    expect(body.summary.scanned).toBe(1)
    expect(body.summary.closed).toBe(0)
    expect(body.summary.failed).toBe(1)
    expect(body.summary.details[0].reason).toContain('DB transaction locked')
  })
})
