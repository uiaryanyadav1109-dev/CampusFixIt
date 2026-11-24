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
  User as UserIcon,
  MessageSquareShare
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/ThemeToggle"
import { cn } from "@/lib/utils"
import type { Role } from "@/lib/permissions"

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles?: Role[]
}

const ALL_NAV_LINKS: NavItem[] = [
  { href: "/community", label: "Campus Feed", icon: MessageSquareShare },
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
    SUPER_ADMIN: "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800/60",
    ADMIN: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
    STAFF: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
    REPORTER: "bg-[#26734D]/10 text-[#26734D] dark:bg-[#70B58B]/20 dark:text-[#70B58B] border-[#26734D]/25 dark:border-[#70B58B]/30",
  }

  const label = role.replace("_", " ")

  return (
    <span className={cn("inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full border tracking-wide uppercase leading-none shadow-2xs", badgeClasses[role])}>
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
              "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs lg:text-sm font-medium transition-all duration-150 select-none",
              isActive
                ? "bg-primary/10 text-primary font-semibold border border-primary/20 shadow-2xs"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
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
              "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors select-none",
              isActive
                ? "bg-primary/10 text-primary font-semibold border border-primary/20"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            )}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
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
    <header className="sticky top-0 z-40 w-full glass-header transition-colors">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 font-bold text-foreground group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
            <Wrench className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="font-heading text-lg font-bold tracking-tight">CampusFixIt</span>
        </Link>

        {/* Desktop Nav */}
        <React.Suspense fallback={<div className="hidden md:flex h-8 w-64 animate-pulse rounded-lg bg-muted/40" />}>
          <DesktopNav userRole={userRole} />
        </React.Suspense>

        {/* Right side items */}
        <div className="flex items-center gap-2.5">
          {status === "loading" ? (
            <div className="h-8 w-20 rounded-lg bg-muted animate-pulse" />
          ) : session ? (
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-full border border-border/80 bg-muted/40 py-1 pl-3 pr-2 shadow-2xs">
                <span className="text-xs font-semibold text-foreground max-w-[180px] truncate">
                  {sessionUser?.name || sessionUser?.email || "Campus User"}
                </span>
                {userRole && <RoleBadge role={userRole} />}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive hover:border-destructive/30"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Sign Out</span>
              </Button>
            </div>
          ) : (
            <Button asChild size="sm" className="h-8 gap-1.5 text-xs font-semibold shadow-xs">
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
        <div className="border-b border-border bg-card p-4 md:hidden space-y-4 shadow-lg animate-in slide-in-from-top-2 duration-150">
          {session && (
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <UserIcon className="h-4 w-4" />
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
                className="h-7 text-xs text-destructive hover:bg-destructive/10 gap-1"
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
