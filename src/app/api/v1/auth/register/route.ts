import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { registerSchema } from '@/schemas/auth'
import { apiCreated, apiError, fromZodError } from '@/lib/api'
import { randomBytes } from 'node:crypto'

export async function POST(request: Request) {
  try {
    const json = await request.json()
    const parsed = registerSchema.safeParse(json)

    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { name, email, password, campusId, departmentId } = parsed.data
    const normalizedEmail = email.toLowerCase().trim()

    // Check duplicate email
    const existingEmail = await db.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingEmail) {
      return apiError(409, 'CONFLICT', 'An account with this email address already exists.')
    }

    // Check duplicate campus ID if provided
    if (campusId) {
      const existingCampusId = await db.user.findFirst({
        where: { campusId: campusId.trim() },
      })
      if (existingCampusId) {
        return apiError(409, 'CONFLICT', 'An account with this Campus ID already exists.')
      }
    }

    // Verify or resolve department if provided
    let validDepartmentId: string | null = null
    if (departmentId) {
      try {
        const dept = await db.department.findFirst({
          where: {
            OR: [
              { id: departmentId },
              { name: { equals: departmentId, mode: 'insensitive' } },
            ],
          },
        })
        if (dept) {
          validDepartmentId = dept.id
        }
      } catch (deptErr) {
        console.warn('[register] Department lookup skipped:', deptErr)
      }
    }

    // Hash password securely
    const passwordHash = await hashPassword(password)

    // Create user in DB (strictly enforced role: REPORTER)
    const user = await db.user.create({
      data: {
        name,
        email: normalizedEmail,
        campusId: campusId ? campusId.trim() : null,
        passwordHash,
        role: 'REPORTER', // Never allow self-grant of staff or admin
        departmentId: validDepartmentId,
        isActive: true,
        emailVerified: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        campusId: true,
        role: true,
        createdAt: true,
      },
    })

    // Create verification token (expires in 24 hours)
    const verifyToken = randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)

    try {
      await db.verificationToken.create({
        data: {
          identifier: normalizedEmail,
          token: verifyToken,
          expires: expiresAt,
        },
      })
    } catch (tokenErr) {
      console.warn('[register] Verification token write warning:', tokenErr)
    }

    return apiCreated({
      user,
      message: 'Account created successfully. Verification token generated.',
    })
  } catch (err) {
    console.error('[register] Unexpected error:', err)
    return apiError(500, 'INTERNAL_ERROR', 'Failed to register account. Please try again.')
  }
}
