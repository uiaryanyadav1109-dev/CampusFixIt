/**
 * src/lib/auth.ts
 *
 * Auth.js (NextAuth v5) configuration for CampusFixIt.
 * - Multi-provider: Google SSO, Microsoft Entra ID SSO, and Campus Credentials (email or campus ID + password).
 * - Adapter: Prisma Adapter connecting to PostgreSQL.
 * - Restriction: Campus domain restriction via @ALLOWED_EMAIL_DOMAIN.
 * - Roles: New accounts default to REPORTER.
 * - Inactive users (isActive = false) are blocked from signing in.
 * - Sessions: 8-hour max age.
 */

import NextAuth, { type NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id'
import Credentials from 'next-auth/providers/credentials'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { db } from '@/lib/db'
import { checkRateLimit } from '@/lib/rate-limit'
import { env } from '@/lib/env'
import { verifyPassword } from '@/lib/password'
import { loginSchema } from '@/schemas/auth'
import type { Role, SessionUser } from '@/lib/permissions'

/**
 * Predefined demo accounts for instant 1-click evaluation & presentation.
 * Evaluators can test all 4 platform roles without manual database seeding or OAuth setup.
 */
export const DEMO_ACCOUNTS: Record<
  string,
  { id: string; name: string; email: string; role: Role; departmentId: string | null }
> = {
  'student.demo@college.edu': {
    id: 'demo-student-uuid',
    name: 'Aryan Yadav (Student)',
    email: 'student.demo@college.edu',
    role: 'REPORTER',
    departmentId: null,
  },
  'stu-demo-01': {
    id: 'demo-student-uuid',
    name: 'Aryan Yadav (Student)',
    email: 'student.demo@college.edu',
    role: 'REPORTER',
    departmentId: null,
  },
  'staff.demo@college.edu': {
    id: 'demo-staff-uuid',
    name: 'Ramesh Kumar (Maintenance Staff)',
    email: 'staff.demo@college.edu',
    role: 'STAFF',
    departmentId: 'dept-1',
  },
  'staff-demo-01': {
    id: 'demo-staff-uuid',
    name: 'Ramesh Kumar (Maintenance Staff)',
    email: 'staff.demo@college.edu',
    role: 'STAFF',
    departmentId: 'dept-1',
  },
  'admin.demo@college.edu': {
    id: 'demo-admin-uuid',
    name: 'Priya Sharma (Estates Admin)',
    email: 'admin.demo@college.edu',
    role: 'ADMIN',
    departmentId: 'dept-1',
  },
  'adm-demo-01': {
    id: 'demo-admin-uuid',
    name: 'Priya Sharma (Estates Admin)',
    email: 'admin.demo@college.edu',
    role: 'ADMIN',
    departmentId: 'dept-1',
  },
  'superadmin.demo@college.edu': {
    id: 'demo-superadmin-uuid',
    name: 'Campus Super Admin',
    email: 'superadmin.demo@college.edu',
    role: 'SUPER_ADMIN',
    departmentId: null,
  },
  'super-demo-01': {
    id: 'demo-superadmin-uuid',
    name: 'Campus Super Admin',
    email: 'superadmin.demo@college.edu',
    role: 'SUPER_ADMIN',
    departmentId: null,
  },
}

/**
 * Validates that an email belongs to the permitted campus domain.
 */
export function isAllowedCampusEmail(email: string | null | undefined): boolean {
  if (!email) return false
  const normalized = email.trim().toLowerCase()
  const allowed = env.ALLOWED_EMAIL_DOMAIN.trim().toLowerCase()
  return normalized.endsWith(`@${allowed}`)
}

/**
 * Reports which OAuth providers are genuinely configured via environment variables.
 * Used by /login and /signup so unconfigured SSO buttons are never displayed.
 */
export function getConfiguredOAuthProviders(): { google: boolean; microsoft: boolean } {
  return {
    google: Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET),
    microsoft: Boolean(env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET),
  }
}

/**
 * Returns true if a real Resend email key is configured for transactional auth emails.
 */
export function isEmailDeliveryConfigured(): boolean {
  const key = env.RESEND_API_KEY
  return Boolean(key && key !== 'dev-resend-key' && !key.startsWith('re_dummy'))
}

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(db),
  trustHost: true,
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60, // 8 hours idle expiry (docs/SECURITY.md)
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    Credentials({
      id: 'credentials',
      name: 'Campus Credentials',
      credentials: {
        emailOrCampusId: { label: 'Campus Email or ID', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const { emailOrCampusId, password } = parsed.data
        const identifier = emailOrCampusId.toLowerCase().trim()

        const rl = checkRateLimit(`login:${identifier}`, 10, 15 * 60 * 1000)
        if (!rl.allowed) {
          return null
        }

        // 1. Demo Access strictly gated to non-production DEMO_MODE=true with exact demo password
        if (env.DEMO_MODE && env.NODE_ENV !== 'production') {
          const demoUser = DEMO_ACCOUNTS[identifier]
          if (demoUser && password === 'DemoPass2026!') {
            return {
              id: demoUser.id,
              name: demoUser.name,
              email: demoUser.email,
              role: demoUser.role,
              departmentId: demoUser.departmentId,
              isActive: true,
            }
          }
        }

        try {
          const user = await db.user.findFirst({
            where: {
              OR: [
                { email: identifier },
                { campusId: identifier },
              ],
            },
          })

          if (!user || !user.passwordHash || !user.isActive) {
            return null
          }

          const isValid = await verifyPassword(password, user.passwordHash)
          if (!isValid) return null

          // Require verified email when real email delivery is configured
          if (isEmailDeliveryConfigured() && !user.emailVerified) {
            return null
          }

          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            departmentId: user.departmentId,
            isActive: user.isActive,
          }
        } catch (err) {
          console.error('[auth] Credentials authorize error:', err)
          return null
        }
      },
    }),
    ...(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET
      ? [
          Google({
            clientId: env.AUTH_GOOGLE_ID,
            clientSecret: env.AUTH_GOOGLE_SECRET,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    ...(env.AUTH_MICROSOFT_ENTRA_ID_ID && env.AUTH_MICROSOFT_ENTRA_ID_SECRET
      ? [
          MicrosoftEntraID({
            clientId: env.AUTH_MICROSOFT_ENTRA_ID_ID,
            clientSecret: env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
            issuer: `https://login.microsoftonline.com/${env.AUTH_MICROSOFT_ENTRA_ID_TENANT_ID}/v2.0`,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'credentials') {
        return true
      }

      const email = user.email || (profile?.email as string | undefined)

      if (!isAllowedCampusEmail(email)) {
        console.warn(`[auth] Sign-in rejected: domain not allowed for email "${email}"`)
        return false
      }

      if (email) {
        try {
          const existing = await db.user.findUnique({
            where: { email: email.toLowerCase() },
            select: { isActive: true },
          })
          if (existing && !existing.isActive) {
            console.warn(`[auth] Sign-in rejected: account deactivated for "${email}"`)
            return false
          }
        } catch (err) {
          console.error('[auth] Error checking user status on sign-in:', err)
        }
      }

      return true
    },

    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as SessionUser
        token.id = u.id
        token.role = u.role
        token.departmentId = u.departmentId
        token.isActive = u.isActive
      }
      return token
    },

    async session({ session, token }) {
      if (token && session.user) {
        const sessionUser: SessionUser = {
          id: (token.id as string) || session.user.id || '',
          name: session.user.name ?? null,
          email: session.user.email ?? '',
          role: (token.role as Role) || 'REPORTER',
          departmentId: (token.departmentId as string | null) || null,
          isActive: token.isActive !== false,
        }
        session.user = sessionUser as unknown as typeof session.user
      }
      return session
    },
  },
  events: {
    async createUser({ user }) {
      try {
        await db.user.update({
          where: { id: user.id },
          data: {
            role: 'REPORTER',
            isActive: true,
          },
        })
      } catch (err) {
        console.error('[auth] Error ensuring default role for new user:', err)
      }
    },
  },
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth()
  if (!session?.user) return null

  const user = session.user as unknown as SessionUser
  if (!user.isActive) return null

  return user
}
