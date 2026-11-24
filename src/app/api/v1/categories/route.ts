import { withAuth, apiSuccess, apiCreated, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const createCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  defaultPriority: z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW']).default('NORMAL'),
  defaultDepartmentId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
})

export async function GET(request: Request) {
  return withAuth(async () => {
    try {
      const categories = await db.category.findMany({
        orderBy: { name: 'asc' },
        include: {
          defaultDepartment: { select: { id: true, name: true } },
          _count: { select: { reports: true } },
        },
      })
      return apiSuccess({ items: categories })
    } catch (err) {
      console.error('[GET /api/v1/categories] error', err)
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
      const parsed = createCategorySchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.category.findUnique({
        where: { name: parsed.data.name },
      })
      if (existing) {
        return apiError(409, 'CONFLICT', 'A category with this name already exists')
      }

      const category = await db.category.create({
        data: parsed.data,
      })

      return apiCreated(category)
    } catch (err) {
      console.error('[POST /api/v1/categories] error', err)
      return Errors.internal()
    }
  })
}
