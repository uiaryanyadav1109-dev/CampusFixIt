import { withAuth, apiSuccess, Errors } from '@/lib/api'
import { db } from '@/lib/db'

/**
 * GET /api/v1/users/staff
 * Lists active maintenance staff users available for assignment.
 * Available to ADMIN and SUPER_ADMIN.
 */
export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { searchParams } = new URL(request.url)
      const departmentId = searchParams.get('departmentId')

      const where: any = {
        role: { in: ['STAFF', 'ADMIN'] },
        isActive: true,
      }

      // Department scope for regular ADMIN
      if (user.role === 'ADMIN' && user.departmentId) {
        where.departmentId = user.departmentId
      } else if (departmentId) {
        where.departmentId = departmentId
      }

      const staff = await db.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          departmentId: true,
          department: { select: { id: true, name: true } },
          _count: {
            select: {
              reportsAssigned: {
                where: {
                  status: { in: ['ASSIGNED', 'IN_PROGRESS'] },
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      })

      return apiSuccess({ items: staff })
    } catch (err) {
      console.error('[GET /api/v1/users/staff] error', err)
      return Errors.internal()
    }
  })
}
