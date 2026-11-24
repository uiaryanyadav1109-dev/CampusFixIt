import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateCategorySchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  defaultPriority: z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW']).optional(),
  defaultDepartmentId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { id } = await params
      const json = await request.json()
      const parsed = updateCategorySchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.category.findUnique({ where: { id } })
      if (!existing) return Errors.notFound('Category')

      const updated = await db.category.update({
        where: { id },
        data: parsed.data,
      })

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/categories/:id] error', err)
      return Errors.internal()
    }
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { id } = await params
      const existing = await db.category.findUnique({
        where: { id },
        include: { _count: { select: { reports: true } } },
      })
      if (!existing) return Errors.notFound('Category')

      if (existing._count.reports > 0) {
        return apiError(
          409,
          'CONFLICT',
          `Cannot delete category because it is referenced by ${existing._count.reports} report(s). Deactivate it instead.`
        )
      }

      await db.category.delete({ where: { id } })
      return apiSuccess({ message: 'Category deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/categories/:id] error', err)
      return Errors.internal()
    }
  })
}
