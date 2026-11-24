import { redirect } from 'next/navigation'
import { getSessionUser } from '@/lib/auth'

/**
 * Server Component layout guard for /admin routes.
 * Ensures that only authenticated users with ADMIN or SUPER_ADMIN roles can enter.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getSessionUser()

  if (!user) {
    redirect('/login?callbackUrl=/admin')
  }

  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    // Redirect unauthorized users to their own home dashboard
    redirect('/my-reports')
  }

  return <>{children}</>
}
