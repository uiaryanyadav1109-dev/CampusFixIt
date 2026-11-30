import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET as getLocations } from '@/app/api/v1/locations/route'
import { GET as getCategories } from '@/app/api/v1/categories/route'
import { GET as getDepartments } from '@/app/api/v1/departments/route'
import { db } from '@/lib/db'
import * as authModule from '@/lib/auth'

describe('T-008: Master Data Read APIs', () => {
  const mockUser = {
    id: 'user-reporter-1',
    name: 'Student Reporter',
    email: 'reporter@college.edu',
    role: 'REPORTER',
    departmentId: null,
    isActive: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(authModule, 'auth').mockResolvedValue({
      user: mockUser,
      expires: new Date(Date.now() + 3600000).toISOString(),
    } as any)
  })

  describe('GET /api/v1/locations', () => {
    it('returns active locations list without leaking internal qrToken', async () => {
      const mockLocations = [
        {
          id: 'loc-1',
          building: 'Main Academic Block',
          floor: '1st Floor',
          room: 'Room 101',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          _count: { reports: 3 },
        },
      ]

      vi.spyOn(db.location, 'count').mockResolvedValueOnce(1)
      vi.spyOn(db.location, 'findMany').mockResolvedValueOnce(mockLocations as any)

      const req = new Request('http://localhost:3000/api/v1/locations')
      const res = await getLocations(req)

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.items).toHaveLength(1)
      expect(data.items[0].building).toBe('Main Academic Block')
      expect(data.items[0].qrToken).toBeUndefined()
      expect(data.total).toBe(1)
    })

    it('filters locations by building parameter', async () => {
      vi.spyOn(db.location, 'count').mockResolvedValueOnce(1)
      const findManySpy = vi.spyOn(db.location, 'findMany').mockResolvedValueOnce([])

      const req = new Request('http://localhost:3000/api/v1/locations?building=Library')
      await getLocations(req)

      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            building: { equals: 'Library', mode: 'insensitive' },
            isActive: true,
          }),
        })
      )
    })

    it('rejects invalid query parameters with 400 VALIDATION_ERROR', async () => {
      const req = new Request('http://localhost:3000/api/v1/locations?page=invalid-page')
      const res = await getLocations(req)

      expect(res.status).toBe(400)
      const data = await res.json()
      expect(data.error.code).toBe('VALIDATION_ERROR')
    })
  })

  describe('GET /api/v1/categories', () => {
    it('returns categories with department and reports count', async () => {
      const mockCategories = [
        {
          id: 'cat-1',
          name: 'Electrical',
          defaultPriority: 'HIGH',
          defaultDepartmentId: 'dept-1',
          isActive: true,
          defaultDepartment: { id: 'dept-1', name: 'Electrical Maintenance' },
          _count: { reports: 12 },
        },
      ]

      vi.spyOn(db.category, 'count').mockResolvedValueOnce(1)
      vi.spyOn(db.category, 'findMany').mockResolvedValueOnce(mockCategories as any)

      const req = new Request('http://localhost:3000/api/v1/categories')
      const res = await getCategories(req)

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.items).toHaveLength(1)
      expect(data.items[0].name).toBe('Electrical')
      expect(data.items[0].defaultDepartment.name).toBe('Electrical Maintenance')
    })

    it('supports priority filtering', async () => {
      vi.spyOn(db.category, 'count').mockResolvedValueOnce(1)
      const findManySpy = vi.spyOn(db.category, 'findMany').mockResolvedValueOnce([])

      const req = new Request('http://localhost:3000/api/v1/categories?priority=CRITICAL')
      await getCategories(req)

      expect(findManySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            defaultPriority: 'CRITICAL',
          }),
        })
      )
    })
  })

  describe('GET /api/v1/departments', () => {
    it('returns list of departments with relationship counts', async () => {
      const mockDepts = [
        {
          id: 'dept-1',
          name: 'Civil Infrastructure',
          isActive: true,
          _count: { users: 4, categories: 2, reports: 15 },
        },
      ]

      vi.spyOn(db.department, 'count').mockResolvedValueOnce(1)
      vi.spyOn(db.department, 'findMany').mockResolvedValueOnce(mockDepts as any)

      const req = new Request('http://localhost:3000/api/v1/departments')
      const res = await getDepartments(req)

      expect(res.status).toBe(200)
      const data = await res.json()
      expect(data.items).toHaveLength(1)
      expect(data.items[0].name).toBe('Civil Infrastructure')
      expect(data.items[0]._count.users).toBe(4)
    })
  })
})
