import { withAuth, apiSuccess, apiCreated, apiError, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'

const locationQuerySchema = z.object({
  building: z.string().max(100).optional(),
  floor: z.string().max(50).optional(),
  qrToken: z.string().max(120).optional(),
  activeOnly: z.enum(['true', 'false']).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  pageSize: z.string().regex(/^\d+$/).optional(),
})

const createLocationSchema = z.object({
  building: z.string().min(1, 'Building is required').max(100).trim(),
  floor: z.string().min(1, 'Floor is required').max(50).trim(),
  room: z.string().min(1, 'Room is required').max(50).trim(),
  isActive: z.boolean().default(true),
})

/**
 * GET /api/v1/locations
 * Returns locations from PostgreSQL, supporting building/floor filtering, activeOnly, and optional pagination.
 * Roles: Any signed-in user (reporters need locations to submit reports; staff/admins need locations for triage).
 */
export async function GET(request: Request) {
  return withAuth(async () => {
    try {
      const url = new URL(request.url)
      const parseResult = locationQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()))
      if (!parseResult.success) {
        return apiError(400, 'VALIDATION_ERROR', parseResult.error.issues[0]?.message || 'Invalid query parameters')
      }

      const { building, floor, qrToken, activeOnly } = parseResult.data
      const hasPagination = url.searchParams.has('page') || url.searchParams.has('pageSize')
      const { page, pageSize, skip } = paginationParams(url.searchParams)

      const where: Prisma.LocationWhereInput = {}
      if (qrToken) {
        where.qrToken = qrToken
      }
      if (building) {
        where.building = { equals: building, mode: 'insensitive' }
      }
      if (floor) {
        where.floor = { equals: floor, mode: 'insensitive' }
      }
      // By default or when activeOnly=true, return active locations. If explicitly activeOnly=false, return all.
      if (activeOnly !== 'false') {
        where.isActive = true
      }

      const total = await db.location.count({ where })

      const locations = await db.location.findMany({
        where,
        orderBy: [{ building: 'asc' }, { floor: 'asc' }, { room: 'asc' }],
        skip: hasPagination ? skip : undefined,
        take: hasPagination ? pageSize : undefined,
        select: {
          id: true,
          building: true,
          floor: true,
          room: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { reports: true } },
        },
      })

      // Mask sensitive or internal fields if any (qrToken is omitted by select)
      return apiSuccess({
        items: locations,
        page: hasPagination ? page : 1,
        pageSize: hasPagination ? pageSize : locations.length,
        total,
      })
    } catch (err) {
      console.error('[GET /api/v1/locations] error', err)
      return Errors.internal()
    }
  })
}

export async function POST(request: Request) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const json = await request.json()
      const parsed = createLocationSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const { building, floor, room, isActive } = parsed.data

      const existing = await db.location.findFirst({
        where: { building, floor, room },
      })
      if (existing) {
        return apiError(409, 'CONFLICT', 'A location with this building, floor and room already exists')
      }

      const location = await db.location.create({
        data: { building, floor, room, isActive },
      })

      return apiCreated(location)
    } catch (err) {
      console.error('[POST /api/v1/locations] error', err)
      return Errors.internal()
    }
  })
}
