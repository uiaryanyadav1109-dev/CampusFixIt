import { withAuth, apiSuccess, apiCreated, apiError, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const createDepartmentSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  isActive: z.boolean().default(true),
})

/**
 * GET /api/v1/departments — list all departments
 * POST /api/v1/departments — create new department (SUPER_ADMIN only)
 */
export async function GET(request: Request) {
  return withAuth(async () => {
    try {
      const departments = await db.department.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              users: true,
              categories: true,
              reports: true,
            },
          },
        },
      })
      return apiSuccess({ items: departments })
    } catch (err) {
      console.error('[GET /api/v1/departments] error', err)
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
      const parsed = createDepartmentSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.department.findUnique({
        where: { name: parsed.data.name },
      })
      if (existing) {
        return apiError(409, 'CONFLICT', 'A department with this name already exists')
      }

      const dept = await db.department.create({
        data: parsed.data,
      })

      return apiCreated(dept)
    } catch (err) {
      console.error('[POST /api/v1/departments] error', err)
      return Errors.internal()
    }
  })
}
