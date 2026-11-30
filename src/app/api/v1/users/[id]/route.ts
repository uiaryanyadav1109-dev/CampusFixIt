import { withAuth, apiSuccess, apiError, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  role: z.enum(['REPORTER', 'STAFF', 'ADMIN', 'SUPER_ADMIN']).optional(),
  departmentId: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
}).strict()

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

      if (parsed.data.departmentId) {
        const dept = await db.department.findUnique({
          where: { id: parsed.data.departmentId },
          select: { id: true },
        })
        if (!dept) {
          return apiError(400, 'VALIDATION_ERROR', 'Specified department does not exist')
        }
      }

      const txResult = await db.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({ where: { id } })
        if (!existing) return { error: Errors.notFound('User') }

        if (
          existing.role === 'SUPER_ADMIN' &&
          ((parsed.data.role && parsed.data.role !== 'SUPER_ADMIN') || parsed.data.isActive === false)
        ) {
          const superAdminCount = await tx.user.count({
            where: { role: 'SUPER_ADMIN', isActive: true },
          })
          if (superAdminCount <= 1) {
            return {
              error: apiError(
                409,
                'CONFLICT',
                'Cannot demote or deactivate the last remaining active Super Administrator.'
              ),
            }
          }
        }

        const updated = await tx.user.update({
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

        if (parsed.data.role && parsed.data.role !== existing.role) {
          await tx.auditLog.create({
            data: {
              actorId: user.id,
              action: 'user.role_changed',
              entity: 'User',
              entityId: id,
              metadata: { oldRole: existing.role, newRole: parsed.data.role },
            },
          })
        }

        if (parsed.data.isActive !== undefined && parsed.data.isActive !== existing.isActive) {
          await tx.auditLog.create({
            data: {
              actorId: user.id,
              action: parsed.data.isActive ? 'user.reactivated' : 'user.deactivated',
              entity: 'User',
              entityId: id,
              metadata: { oldActive: existing.isActive, newActive: parsed.data.isActive },
            },
          })
        }

        if (parsed.data.departmentId !== undefined && parsed.data.departmentId !== existing.departmentId) {
          await tx.auditLog.create({
            data: {
              actorId: user.id,
              action: 'user.department_changed',
              entity: 'User',
              entityId: id,
              metadata: { oldDepartmentId: existing.departmentId, newDepartmentId: parsed.data.departmentId },
            },
          })
        }

        return { updated }
      })

      if (txResult.error) return txResult.error
      return apiSuccess(txResult.updated)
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

      // Cannot delete self
      if (id === user.id) {
        return apiError(409, 'CONFLICT', 'You cannot delete your own account.')
      }

      const txResult = await db.$transaction(async (tx) => {
        const existing = await tx.user.findUnique({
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
        if (!existing) return { error: Errors.notFound('User') }

        if (existing.role === 'SUPER_ADMIN' && existing.isActive) {
          const superAdminCount = await tx.user.count({
            where: { role: 'SUPER_ADMIN', isActive: true },
          })
          if (superAdminCount <= 1) {
            return {
              error: apiError(409, 'CONFLICT', 'Cannot delete the last remaining active Super Administrator.'),
            }
          }
        }

        const totalReferences =
          existing._count.reportsCreated + existing._count.reportsAssigned + existing._count.assignmentsMade
        if (totalReferences > 0) {
          return {
            error: apiError(
              409,
              'CONFLICT',
              `Cannot delete user because they are associated with ${totalReferences} report/assignment record(s). Deactivate the account instead.`
            ),
          }
        }

        await tx.user.delete({ where: { id } })
        await tx.auditLog.create({
          data: {
            actorId: user.id,
            action: 'user.deleted',
            entity: 'User',
            entityId: id,
            metadata: { email: existing.email, role: existing.role },
          },
        })

        return { ok: true }
      })

      if (txResult.error) return txResult.error
      return apiSuccess({ message: 'User deleted successfully' })
    } catch (err) {
      console.error('[DELETE /api/v1/users/:id] error', err)
      return Errors.internal()
    }
  })
}
