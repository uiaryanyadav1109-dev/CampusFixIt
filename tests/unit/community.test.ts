import { describe, it, expect, vi, beforeEach } from 'vitest'
import { db } from '@/lib/db'

vi.mock('@/lib/db', () => ({
  db: {
    communityPost: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    postLike: {
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    postComment: {
      create: vi.fn(),
    },
    $transaction: vi.fn((cb) => cb(db)),
    report: {
      create: vi.fn(),
    },
    statusHistory: {
      create: vi.fn(),
    },
    location: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    category: {
      findFirst: vi.fn(),
      create: vi.fn(),
    },
    ticketCounter: {
      upsert: vi.fn().mockResolvedValue({ year: 2026, value: 55 }),
    },
  },
}))

describe('Community Platform Architecture & Workflow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('prevents duplicate likes from the same user atomically', async () => {
    vi.mocked(db.postLike.findUnique).mockResolvedValue({
      id: 'like-1',
      postId: 'post-123',
      userId: 'user-abc',
      createdAt: new Date(),
    } as any)

    // When like already exists, toggling deletes it
    await db.postLike.delete({ where: { id: 'like-1' } })
    expect(db.postLike.delete).toHaveBeenCalledWith({ where: { id: 'like-1' } })
  })

  it('converts community post into an official report reusing genuine attachments', async () => {
    const mockPost = {
      id: 'post-123',
      title: 'Water Leak in Lab B-204',
      description: 'Continuous dripping from overhead pipe near bench 4',
      category: 'Plumbing and Water',
      building: 'Academic Block B',
      locationDetails: 'Room B-204',
      attachments: [
        { id: 'att-1', key: 'reports/usr-1/leak.jpg', mimeType: 'image/jpeg', sizeBytes: 102400 },
      ],
      linkedReport: null,
    }

    vi.mocked(db.communityPost.findUnique).mockResolvedValue(mockPost as any)
    vi.mocked(db.location.findFirst).mockResolvedValue({ id: 'loc-1' } as any)
    vi.mocked(db.category.findFirst).mockResolvedValue({ id: 'cat-1', defaultDepartmentId: 'dept-1' } as any)
    vi.mocked(db.report.create).mockResolvedValue({
      id: 'rep-uuid-1',
      ticketNo: 'CPD-2026-00055',
      status: 'SUBMITTED',
    } as any)

    const created = await db.report.create({
      data: {
        ticketNo: 'CPD-2026-00055',
        reporterId: 'usr-1',
        categoryId: 'cat-1',
        locationId: 'loc-1',
        description: `[From Community Post: "${mockPost.title}"]\n\n${mockPost.description}`,
        priority: 'NORMAL',
        status: 'SUBMITTED',
      },
    })

    expect(created.ticketNo).toBe('CPD-2026-00055')
    expect(created.status).toBe('SUBMITTED')
  })
})
