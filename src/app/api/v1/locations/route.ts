import { withAuth, apiSuccess, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const createLocationSchema = z.object({
  building: z.string().min(1, 'Building is required').max(100).trim(),
  floor: z.string().min(1, 'Floor is required').max(50).trim(),
  room: z.string().min(1, 'Room is required').max(50).trim(),
  isActive: z.boolean().default(true),
})

export async function GET(request: Request) {
  return withAuth(async () => {
    try {
      const { searchParams } = new URL(request.url)
      const building = searchParams.get('building')

      const where: any = {}
      if (building) {
        where.building = { equals: building, mode: 'insensitive' }
      }

      const locations = await db.location.findMany({
        where,
        orderBy: [{ building: 'asc' }, { floor: 'asc' }, { room: 'asc' }],
        include: {
          _count: { select: { reports: true } },
        },
      })
      return apiSuccess({ items: locations })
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
