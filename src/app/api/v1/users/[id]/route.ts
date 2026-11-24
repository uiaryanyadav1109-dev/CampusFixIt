import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  role: z.enum(['REPORTER', 'STAFF', 'ADMIN', 'SUPER_ADMIN']).optional(),
  departmentId: z.string().optional().nullable(),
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
      const parsed = updateUserSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const existing = await db.user.findUnique({ where: { id } })
      if (!existing) return Errors.notFound('User')

      // Safety rule from API_SPEC: SUPER_ADMIN cannot demote or deactivate themselves if they are the last SUPER_ADMIN
      if (existing.role === 'SUPER_ADMIN' && (parsed.data.role && parsed.data.role !== 'SUPER_ADMIN' || parsed.data.isActive === false)) {
        const superAdminCount = await db.user.count({
          where: { role: 'SUPER_ADMIN', isActive: true },
        })
        if (superAdminCount <= 1) {
          return apiError(
            409,
            'CONFLICT',
            'Cannot demote or deactivate the last remaining active Super Administrator.'
          )
        }
      }

      const updated = await db.user.update({
        where: { id },
        data: parsed.data,
        select: {
          id: true,
          name: true,
          email: true,
          campusId: true,
          role: true,
          departmentId: true,
          isActive: true,
        },
      })

      // Audit log for role change
      if (parsed.data.role && parsed.data.role !== existing.role) {
        await db.auditLog.create({
          data: {
            actorId: user.id,
            action: 'user.role_changed',
            entity: 'User',
            entityId: id,
            metadata: { oldRole: existing.role, newRole: parsed.data.role },
          },
        })
      }

      return apiSuccess(updated)
    } catch (err) {
      console.error('[PATCH /api/v1/users/:id] error', err)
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
      const existing = await db.user.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              reportsCreated: true,
              reportsAssigned: true,
              assignmentsMade: true,
            },
          },
        },
      })
      if (!existing) return Errors.notFound('User')

      // Cannot delete self
      if (id === user.id) {
        return apiError(409, 'CONFLICT', 'You cannot delete your own account.')
      }

      // Referential integrity check
      const totalReferences =
        existing._count.reportsCreated + existing._count.reportsAssigned + existing._count.assignmentsMade
      if (totalReferences > 0) {
        return apiError(
          409,
          'CONFLICT',
          `Cannot delete user because they are associated with ${totalReferences} report/assignment record(s). Deactivate the account instead.`
        )
      }

      await db.user.delete({ where: { id } })
      return apiSuccess({ message: 'User deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/users/:id] error', err)
      return Errors.internal()
    }
  })
}
