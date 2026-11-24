import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateLocationSchema = z.object({
  building: z.string().min(1).max(100).trim().optional(),
  floor: z.string().min(1).max(50).trim().optional(),
  room: z.string().min(1).max(50).trim().optional(),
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
      const parsed = updateLocationSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.location.findUnique({ where: { id } })
      if (!existing) return Errors.notFound('Location')

      const updated = await db.location.update({
        where: { id },
        data: parsed.data,
      })

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/locations/:id] error', err)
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
      const existing = await db.location.findUnique({
        where: { id },
        include: { _count: { select: { reports: true } } },
      })
      if (!existing) return Errors.notFound('Location')

      if (existing._count.reports > 0) {
        return apiError(
          409,
          'CONFLICT',
          `Cannot delete location because it is referenced by ${existing._count.reports} report(s). Deactivate it instead.`
        )
      }

      await db.location.delete({ where: { id } })
      return apiSuccess({ message: 'Location deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/locations/:id] error', err)
      return Errors.internal()
    }
  })
}
