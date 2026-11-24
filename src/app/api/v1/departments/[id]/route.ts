import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateDepartmentSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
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
      const parsed = updateDepartmentSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.department.findUnique({ where: { id } })
      if (!existing) return Errors.notFound('Department')

      const updated = await db.department.update({
        where: { id },
        data: parsed.data,
      })

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/departments/:id] error', err)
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
      const existing = await db.department.findUnique({
        where: { id },
        include: {
          _count: { select: { reports: true, categories: true, users: true } },
        },
      })
      if (!existing) return Errors.notFound('Department')

      // Referential integrity check
      if (existing._count.reports > 0) {
        return apiError(
          409,
          'CONFLICT',
          `Cannot delete department because it is referenced by ${existing._count.reports} report(s). Deactivate it instead.`
        )
      }

      await db.department.delete({ where: { id } })
      return apiSuccess({ message: 'Department deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/departments/:id] error', err)
      return Errors.internal()
    }
  })
}
