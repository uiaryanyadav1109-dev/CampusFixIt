import { withAuth, apiSuccess, apiCreated, apiError, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'

const categoryQuerySchema = z.object({
  departmentId: z.string().uuid().optional(),
  priority: z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW']).optional(),
  activeOnly: z.enum(['true', 'false']).optional(),
  page: z.string().regex(/^\d+$/).optional(),
  pageSize: z.string().regex(/^\d+$/).optional(),
})

const createCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).trim(),
  defaultPriority: z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW']).default('NORMAL'),
  defaultDepartmentId: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
})

/**
 * GET /api/v1/categories
 * Returns categories from PostgreSQL, supporting department filtering, priority filtering, and pagination.
 * Roles: Any signed-in user (reporters need categories to file reports; admins need categories to manage triage).
 */
export async function GET(request: Request) {
  return withAuth(async () => {
    try {
      const url = new URL(request.url)
      const parseResult = categoryQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()))
      if (!parseResult.success) {
        return apiError(400, 'VALIDATION_ERROR', parseResult.error.issues[0]?.message || 'Invalid query parameters')
      }

      const { departmentId, priority, activeOnly } = parseResult.data
      const hasPagination = url.searchParams.has('page') || url.searchParams.has('pageSize')
      const { page, pageSize, skip } = paginationParams(url.searchParams)

      const where: Prisma.CategoryWhereInput = {}
      if (departmentId) {
        where.defaultDepartmentId = departmentId
      }
      if (priority) {
        where.defaultPriority = priority
      }
      if (activeOnly !== 'false') {
        where.isActive = true
      }

      const total = await db.category.count({ where })

      const categories = await db.category.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: hasPagination ? skip : undefined,
        take: hasPagination ? pageSize : undefined,
        include: {
          defaultDepartment: { select: { id: true, name: true } },
          _count: { select: { reports: true } },
        },
      })

      return apiSuccess({
        items: categories,
        page: hasPagination ? page : 1,
        pageSize: hasPagination ? pageSize : categories.length,
        total,
      })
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
