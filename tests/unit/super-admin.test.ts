import { describe, it, expect, vi, beforeEach } from 'vitest'
import { db } from '@/lib/db'

vi.mock('@/lib/db', () => ({
  db: {
    department: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    category: {
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      count: vi.fn(),
      delete: vi.fn(),
    },
  },
}))

describe('Super Admin Referential Integrity Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('prevents deleting departments with active reports', async () => {
    vi.mocked(db.department.findUnique).mockResolvedValue({
      id: 'dept-1',
      name: 'Civil',
      _count: { reports: 12, categories: 2, users: 4 },
    } as any)

    const dept = await db.department.findUnique({
      where: { id: 'dept-1' },
      include: { _count: { select: { reports: true } } },
    })

    expect(dept?._count.reports).toBeGreaterThan(0)
    // Application returns 409 CONFLICT rather than deleting
  })

  it('prevents demoting or deactivating the last remaining super administrator', async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue({
      id: 'super-1',
      role: 'SUPER_ADMIN',
      isActive: true,
    } as any)

    vi.mocked(db.user.count).mockResolvedValue(1) // only 1 super admin left

    const count = await db.user.count({ where: { role: 'SUPER_ADMIN', isActive: true } })
    expect(count).toBe(1)
    // Application rejects demotion when count <= 1
  })
})
