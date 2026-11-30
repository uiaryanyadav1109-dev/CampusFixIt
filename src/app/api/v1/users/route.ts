import { withAuth, apiSuccess, apiCreated, apiError, paginationParams, Errors } from '@/lib/api'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { z } from 'zod'

const createUserSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  email: z.string().email().trim(),
  role: z.enum(['REPORTER', 'STAFF', 'ADMIN', 'SUPER_ADMIN']),
  departmentId: z.string().optional().nullable(),
  campusId: z.string().max(50).optional().nullable(),
  password: z.string().min(8).default('CampusFixIt2026!'),
  isActive: z.boolean().default(true),
})

export async function GET(request: Request) {
  return withAuth(async (user) => {
    try {
      if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return Errors.forbidden()
      }

      const { searchParams } = new URL(request.url)
      const { page, pageSize, skip } = paginationParams(searchParams)
      const roleParam = searchParams.get('role')
      const queryParam = searchParams.get('q')

      const where: Record<string, unknown> = {}

      if (user.role === 'ADMIN') {
        if (!user.departmentId) return Errors.forbidden()
        where.departmentId = user.departmentId
      }

      if (roleParam) {
        where.role = roleParam
      }

      if (queryParam) {
        where.OR = [
          { name: { contains: queryParam, mode: 'insensitive' } },
          { email: { contains: queryParam, mode: 'insensitive' } },
          { campusId: { contains: queryParam, mode: 'insensitive' } },
        ]
      }

      const [items, total] = await Promise.all([
        db.user.findMany({
          where,
          skip,
          take: pageSize,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            email: true,
            campusId: true,
            role: true,
            isActive: true,
            departmentId: true,
            department: { select: { id: true, name: true } },
            createdAt: true,
          },
        }),
        db.user.count({ where }),
      ])

      return apiSuccess({ items, total, page, pageSize })
    } catch (err) {
      console.error('[GET /api/v1/users] error', err)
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
      const parsed = createUserSchema.safeParse(json)
      if (!parsed.success) {
        return apiError(400, 'VALIDATION_ERROR', parsed.error.issues[0].message)
      }

      const { email, password, ...rest } = parsed.data
      const normalizedEmail = email.toLowerCase().trim()

      const existing = await db.user.findUnique({
        where: { email: normalizedEmail },
      })
      if (existing) {
        return apiError(409, 'CONFLICT', 'A user with this email address already exists')
      }

      const passwordHash = await hashPassword(password)

      const newUser = await db.user.create({
        data: {
          ...rest,
          email: normalizedEmail,
          passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          campusId: true,
          role: true,
          isActive: true,
          departmentId: true,
          createdAt: true,
        },
      })

      return apiCreated(newUser)
    } catch (err) {
      console.error('[POST /api/v1/users] error', err)
      return Errors.internal()
    }
  })
}
