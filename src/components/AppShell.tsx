"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Wrench,
  PlusCircle,
  FileText,
  ListTodo,
  Shield,
  BarChart3,
  Settings,
  ChevronRight,
  Menu,
  X,
  LogOut,
  Building,
  Home,
  MessageSquareShare,
  Search,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"
import { Button } from "@/components/ui/button"
import { CommandPalette } from "@/components/CommandPalette"
import { cn } from "@/lib/utils"

export type AppRole = "REPORTER" | "STAFF" | "ADMIN" | "SUPER_ADMIN"

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: AppRole[]
  badge?: string
}

const ALL_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: Home, roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"] },
  { href: "/community", label: "Campus Feed", icon: MessageSquareShare, roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"] },
  { href: "/report/new", label: "Report Damage", icon: PlusCircle, roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"] },
  { href: "/my-reports", label: "My Reports", icon: FileText, roles: ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"] },
  { href: "/staff/tasks", label: "Staff Tasks", icon: ListTodo, roles: ["STAFF", "ADMIN", "SUPER_ADMIN"] },
  { href: "/admin", label: "Admin Triage", icon: Shield, roles: ["ADMIN", "SUPER_ADMIN"] },
  { href: "/admin/reports", label: "All Reports", icon: Building, roles: ["ADMIN", "SUPER_ADMIN"] },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3, roles: ["ADMIN", "SUPER_ADMIN"] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["SUPER_ADMIN"] },
]

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [mounted, setMounted] = React.useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false)
  const [isCommandOpen, setIsCommandOpen] = React.useState(false)

  // Global Keyboard listener for ⌘K / Ctrl+K
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        setIsCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Compute default role deterministically so server HTML and client initial render match 100%
  const getInitialRole = (): AppRole => {
    if (pathname?.startsWith("/admin/settings")) return "SUPER_ADMIN"
    if (pathname?.startsWith("/admin")) return "ADMIN"
    if (pathname?.startsWith("/staff")) return "STAFF"
    return "STAFF"
  }

  const [currentRole, setCurrentRole] = React.useState<AppRole>(getInitialRole)

  // After mount, hydrate user preference from localStorage if saved
  React.useEffect(() => {
    setMounted(true)
    const saved = localStorage.getItem("campusfixit_active_role") as AppRole
    if (saved && ["REPORTER", "STAFF", "ADMIN", "SUPER_ADMIN"].includes(saved)) {
      setCurrentRole(saved)
    }
  }, [])

  const [mobileOpen, setMobileOpen] = React.useState(false)

  const handleRoleChange = (role: AppRole) => {
    setCurrentRole(role)
    if (typeof window !== "undefined") {
      localStorage.setItem("campusfixit_active_role", role)
    }
  }

  // Filter navigation items by active user role
  const visibleNav = ALL_NAV_ITEMS.filter((item) => item.roles.includes(currentRole))

  // Determine current breadcrumbs from pathname
  const getBreadcrumbs = () => {
    if (pathname === "/") return [{ label: "Home", href: "/" }]
    const segments = pathname.split("/").filter(Boolean)
    const crumbs = [{ label: "Home", href: "/" }]
    let cumulative = ""
    for (const seg of segments) {
      cumulative += `/${seg}`
      let label = seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ")
      if (seg === "new") label = "New Report"
      if (seg === "rep-101" || seg === "rep-102") label = "Ticket " + seg.toUpperCase()
      crumbs.push({ label, href: cumulative })
    }
    return crumbs
  }

  const breadcrumbs = getBreadcrumbs()

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* GLOBAL COMMAND PALETTE */}
      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        userRole={currentRole}
      />

      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-border lg:bg-card z-30 transition-all duration-200 ease-in-out",
          isSidebarCollapsed ? "lg:w-20" : "lg:w-64"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Wrench className="h-5 w-5" />
            </div>
            {!isSidebarCollapsed && (
              <div className="flex flex-col">
                <span className="text-base font-bold leading-tight text-foreground">CampusFixIt</span>
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Campus Ops</span>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
            className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
            aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isSidebarCollapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>

        {/* Role Preview Switcher Badge */}
        {!isSidebarCollapsed ? (
          <div className="px-4 py-3 border-b border-border bg-muted/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Active Role</span>
              <span className="text-[10px] font-mono text-primary font-medium">Simulation</span>
            </div>
            <select
              value={currentRole}
              onChange={(e) => handleRoleChange(e.target.value as AppRole)}
              className="mt-1.5 w-full h-8 rounded-md border border-input bg-card px-2 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              aria-label="Switch active demonstration role"
            >
              <option value="STAFF">Maintenance Staff</option>
              <option value="ADMIN">Administrator</option>
              <option value="SUPER_ADMIN">Super Administrator</option>
              <option value="REPORTER">Student / Reporter</option>
            </select>
          </div>
        ) : (
          <div className="py-2.5 flex justify-center border-b border-border bg-muted/40" title={`Current: ${currentRole}`}>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
        )}

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 px-2.5 py-4 overflow-y-auto" aria-label="Sidebar Navigation">
          {!isSidebarCollapsed && (
            <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Menu
            </div>
          )}
          {visibleNav.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== "/" && pathname?.startsWith(item.href + "/"))
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isSidebarCollapsed ? item.label : undefined}
                className={cn(
                  "flex items-center rounded-lg text-xs font-semibold transition-colors",
                  isSidebarCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2",
                  isActive
                    ? "bg-primary text-primary-foreground font-bold shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-primary-foreground" : "text-muted-foreground")} />
                  {!isSidebarCollapsed && <span>{item.label}</span>}
                </div>
                {!isSidebarCollapsed && item.badge && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-bold",
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="border-t border-border p-3.5 bg-muted/20">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary text-xs">
              {currentRole === "STAFF" ? "RK" : currentRole === "ADMIN" ? "PS" : currentRole === "SUPER_ADMIN" ? "AS" : "AY"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground leading-tight">
                {currentRole === "STAFF"
                  ? "Ramesh Kumar"
                  : currentRole === "ADMIN"
                  ? "Priya Sharma"
                  : currentRole === "SUPER_ADMIN"
                  ? "Dr. Swaminathan"
                  : "Aryan Yadav"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {currentRole.toLowerCase()}@college.edu
              </p>
            </div>
            <Link
              href="/login"
              className="text-muted-foreground hover:text-foreground transition-colors p-1"
              title="Sign in / switch user"
              aria-label="Sign in"
            >
              <LogOut className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative flex w-72 max-w-xs flex-1 flex-col bg-card border-r border-border p-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 font-bold">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Wrench className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-foreground">CampusFixIt</span>
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-3 border-b border-border">
              <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                Active Simulation Role
              </label>
              <select
                value={currentRole}
                onChange={(e) => handleRoleChange(e.target.value as AppRole)}
                className="w-full h-8 rounded-md border border-input bg-card px-2 text-xs font-semibold text-foreground"
              >
                <option value="STAFF">Maintenance Staff</option>
                <option value="ADMIN">Administrator</option>
                <option value="SUPER_ADMIN">Super Administrator</option>
                <option value="REPORTER">Student / Reporter</option>
              </select>
            </div>

            <nav className="flex-1 space-y-1 py-3 overflow-y-auto" aria-label="Mobile Navigation">
              {visibleNav.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold",
                      isActive
                        ? "bg-primary text-primary-foreground font-bold"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                )
              })}
            </nav>

            <div className="border-t border-border pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Appearance</span>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MAIN WRAPPER */}
      <div
        className={cn(
          "flex flex-1 flex-col transition-all duration-200 ease-in-out",
          isSidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        )}
      >
        {/* STICKY TOP NAVBAR */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          {/* Left: Mobile trigger & Breadcrumbs */}
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-muted-foreground hover:text-foreground"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Quick Command Palette Button */}
            <button
              onClick={() => setIsCommandOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 hover:bg-muted px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              title="Search and shortcuts"
              aria-label="Open command palette"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Search & actions...</span>
              <kbd className="hidden sm:inline px-1 py-0.2 rounded border border-border bg-card font-mono text-[9px]">⌘K</kbd>
            </button>

            {/* Breadcrumb path */}
            <nav className="hidden md:flex items-center gap-1.5 text-xs text-muted-foreground ml-2" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1
                return (
                  <React.Fragment key={crumb.href}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />}
                    {isLast ? (
                      <span className="font-semibold text-foreground">{crumb.label}</span>
                    ) : (
                      <Link href={crumb.href} className="hover:text-foreground transition-colors">
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                )
              })}
            </nav>
          </div>

          {/* Right: Quick actions, Theme toggle & Profile */}
          <div className="flex items-center gap-2.5">
            {/* Quick action: Report */}
            <Button asChild size="sm" className="hidden sm:inline-flex h-8 gap-1.5 text-xs font-semibold">
              <Link href="/report/new">
                <PlusCircle className="h-3.5 w-3.5" />
                <span>New Report</span>
              </Link>
            </Button>

            {/* Theme Switcher */}
            <ThemeToggle />

            {/* Role indicator pill */}
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>{currentRole}</span>
            </div>
          </div>
        </header>

        {/* MAIN PAGE CONTENT */}
        <main className="flex-1 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense fallback={<div className="flex min-h-screen bg-background items-center justify-center" />}>
      <AppShellContent>{children}</AppShellContent>
    </React.Suspense>
  )
}
