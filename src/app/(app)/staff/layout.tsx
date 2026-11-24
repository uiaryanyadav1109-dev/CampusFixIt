import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'

/**
 * Server Component layout guard for /staff routes.
 * Ensures that only authenticated users with STAFF, ADMIN, or SUPER_ADMIN roles can enter.
 */
export default async function StaffLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getSessionUser()

  if (!user) {
    redirect('/login?callbackUrl=/staff/tasks')
  }

  if (user.role !== 'STAFF' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    redirect('/my-reports')
  }

  return <>{children}</>
}
