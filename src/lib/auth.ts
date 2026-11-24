/**
 * src/lib/auth.ts
 *
 * Auth.js (NextAuth v5) configuration for CampusFixIt.
 * - Providers: Google SSO and Microsoft Entra ID SSO.
 * - Adapter: Prisma Adapter connecting to PostgreSQL.
 * - Restriction: Only emails ending with @ALLOWED_EMAIL_DOMAIN are admitted.
 * - Roles: New accounts default to REPORTER. Roles can only be updated by SUPER_ADMIN.
 * - Inactive users (isActive = false) are blocked from signing in.
 * - Sessions: 8-hour max age, database sessions.
 */

import NextAuth, { type NextAuthConfig } from 'next-auth'
import Google from 'next-auth/providers/google'
import MicrosoftEntraID from 'next-auth/providers/microsoft-entra-id'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { db } from '@/lib/db'
import { env } from '@/lib/env'
import type { Role, SessionUser } from '@/lib/permissions'

/**
 * Validates that an email belongs to the permitted campus domain.
 */
export function isAllowedCampusEmail(email: string | null | undefined): boolean {
  if (!email) return false
  const normalized = email.trim().toLowerCase()
  const allowed = env.ALLOWED_EMAIL_DOMAIN.trim().toLowerCase()
  // Check exact domain match after @
  return normalized.endsWith(`@${allowed}`)
}

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(db),
  session: {
    strategy: 'database',
    maxAge: 8 * 60 * 60, // 8 hours idle expiry (docs/SECURITY.md)
    updateAge: 60 * 60, // Update session in database every 1 hour
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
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
    /**
     * Sign-in guard:
     * 1. Check campus email domain restriction.
     * 2. If the user already exists in DB, ensure isActive !== false.
     */
    async signIn({ user, profile }) {
      const email = user.email || (profile?.email as string | undefined)

      if (!isAllowedCampusEmail(email)) {
        console.warn(`[auth] Sign-in rejected: domain not allowed for email "${email}"`)
        return false // Redirects to /login?error=AccessDenied
      }

      // Check existing user activity status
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
          // If DB is unreachable or in mock mode, continue gracefully
          console.error('[auth] Error checking user status on sign-in:', err)
        }
      }

      return true
    },

    /**
     * Session callback: attaches role, departmentId, and isActive to session.user.
     */
    async session({ session, user }) {
      if (session.user && user) {
        const dbUser = user as unknown as {
          id: string
          role?: Role
          departmentId?: string | null
          isActive?: boolean
        }

        const sessionUser: SessionUser = {
          id: dbUser.id,
          name: session.user.name ?? null,
          email: session.user.email ?? '',
          role: dbUser.role ?? 'REPORTER',
          departmentId: dbUser.departmentId ?? null,
          isActive: dbUser.isActive ?? true,
        }

        session.user = sessionUser as unknown as typeof session.user
      }
      return session
    },
  },
  events: {
    async createUser({ user }) {
      // Ensure any newly created user from OAuth starts with default role REPORTER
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

/**
 * Server-side helper to get typed SessionUser.
 * Returns null if unauthenticated or inactive.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth()
  if (!session?.user) return null

  const user = session.user as unknown as SessionUser
  if (!user.isActive) return null

  return user
}
