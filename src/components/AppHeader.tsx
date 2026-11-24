"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
import { 
  Wrench, 
  Menu, 
  X, 
  PlusCircle, 
  ListTodo, 
  Shield, 
  FileText, 
  BarChart3, 
  Settings, 
  LogIn, 
  LogOut, 
  User as UserIcon 
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/ThemeToggle"
import { cn } from "@/lib/utils"
import type { Role } from "@/lib/permissions"

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles?: Role[] // If undefined, visible to all
}

const ALL_NAV_LINKS: NavItem[] = [
  { href: "/report/new", label: "Report Damage", icon: PlusCircle },
  { href: "/my-reports", label: "My Reports", icon: FileText },
  { href: "/staff/tasks", label: "Staff Tasks", icon: ListTodo, roles: ["STAFF", "ADMIN", "SUPER_ADMIN"] },
  { href: "/admin", label: "Admin Triage", icon: Shield, roles: ["ADMIN", "SUPER_ADMIN"] },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, roles: ["ADMIN", "SUPER_ADMIN"] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["SUPER_ADMIN"] },
]

function getVisibleLinks(userRole?: Role) {
  return ALL_NAV_LINKS.filter((item) => {
    if (!item.roles) return true
    if (!userRole) return false
    return item.roles.includes(userRole)
  })
}

function RoleBadge({ role }: { role: Role }) {
  const badgeClasses: Record<Role, string> = {
    SUPER_ADMIN: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    ADMIN: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    STAFF: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    REPORTER: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  }

  const label = role.replace("_", " ")

  return (
    <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-wide uppercase", badgeClasses[role])}>
      {label}
    </span>
  )
}

function DesktopNav({ userRole }: { userRole?: Role }) {
  const pathname = usePathname()
  const links = getVisibleLinks(userRole)

  return (
    <nav className="hidden md:flex md:items-center md:gap-1" aria-label="Main Navigation">
      {links.map((link) => {
        const Icon = link.icon
        const isActive = pathname === link.href || (link.href !== "/" && pathname?.startsWith(link.href + "/"))
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs lg:text-sm font-medium transition-colors",
              isActive
                ? "bg-accent text-accent-foreground font-semibold"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="h-4 w-4" />
            <span>{link.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function MobileNav({ userRole, onClose }: { userRole?: Role; onClose: () => void }) {
  const pathname = usePathname()
  const links = getVisibleLinks(userRole)

  return (
    <nav className="flex flex-col gap-1.5" aria-label="Mobile Navigation">
      {links.map((link) => {
        const Icon = link.icon
        const isActive = pathname === link.href || (link.href !== "/" && pathname?.startsWith(link.href + "/"))
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-accent text-accent-foreground font-semibold"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="h-4 w-4" />
            <span>{link.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export function AppHeader() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)

  const sessionUser = session?.user as unknown as { role?: Role; name?: string; email?: string } | undefined
  const userRole = sessionUser?.role

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="text-lg tracking-tight">CampusFixIt</span>
        </Link>

        {/* Desktop Nav */}
        <React.Suspense fallback={<div className="hidden md:flex h-8 w-64" />}>
          <DesktopNav userRole={userRole} />
        </React.Suspense>

        {/* Right side items */}
        <div className="flex items-center gap-2">
          {status === "loading" ? (
            <div className="h-8 w-20 rounded-md bg-muted animate-pulse" />
          ) : session ? (
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="flex flex-col items-end">
                <span className="text-xs font-semibold text-foreground line-clamp-1 max-w-[140px]">
                  {sessionUser?.name || sessionUser?.email || "Campus User"}
                </span>
                {userRole && <RoleBadge role={userRole} />}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Sign Out</span>
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" className="h-8 gap-1.5 text-xs font-semibold">
              <Link href={`/login?callbackUrl=${encodeURIComponent(pathname || "/")}`}>
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </Link>
            </Button>
          )}

          <ThemeToggle />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-background p-4 md:hidden space-y-4">
          {session && (
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                  <UserIcon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">{sessionUser?.name || sessionUser?.email}</p>
                  {userRole && <RoleBadge role={userRole} />}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false)
                  signOut({ callbackUrl: "/" })
                }}
                className="h-7 text-xs text-destructive gap-1"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign Out</span>
              </Button>
            </div>
          )}

          <React.Suspense fallback={<div className="h-32" />}>
            <MobileNav userRole={userRole} onClose={() => setMobileMenuOpen(false)} />
          </React.Suspense>
        </div>
      )}
    </header>
  )
}
