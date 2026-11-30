"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession, signOut } from "next-auth/react"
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
  MessageSquareShare,
  Search,
  PanelLeftClose,
  PanelLeft,
  LayoutDashboard,
  Bookmark,
  Bell,
  Flag,
  ScrollText,
  User,
  HelpCircle,
  Info,
  ChevronDown,
  MapPin,
  Users,
  Activity,
} from "lucide-react"
import { ThemeToggle } from "@/components/ThemeToggle"
import { Button } from "@/components/ui/button"
import { CommandPalette } from "@/components/CommandPalette"
import { OnboardingTour, triggerOnboardingRestart } from "@/components/OnboardingTour"
import { getVisibleNavGroups, type AppNavIconName } from "@/lib/navigation"
import type { Role } from "@/lib/permissions"
import { cn } from "@/lib/utils"

const ICON_MAP: Record<AppNavIconName, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  PlusCircle,
  FileText,
  MessageSquareShare,
  Bookmark,
  Bell,
  Wrench,
  ListTodo,
  Shield,
  Building,
  BarChart3,
  Flag,
  Settings,
  ScrollText,
  User,
  HelpCircle,
  Search,
  MapPin,
  Users,
  Activity,
}

function getInitials(name?: string | null, email?: string | null): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    return parts[0].slice(0, 2).toUpperCase()
  }
  if (email) return email.slice(0, 2).toUpperCase()
  return "CF"
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("campusfixit_sidebar_collapsed") === "true"
    }
    return false
  })
  const [collapsedGroups, setCollapsedGroups] = React.useState<string[]>([])
  const [isCommandOpen, setIsCommandOpen] = React.useState(false)

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev
      if (typeof window !== "undefined") {
        localStorage.setItem("campusfixit_sidebar_collapsed", String(next))
      }
      return next
    })
  }

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((id) => id !== groupId) : [...prev, groupId]
    )
  }
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false)
  const [notifMenuOpen, setNotifMenuOpen] = React.useState(false)
  const [notificationCount, setNotificationCount] = React.useState<number>(0)
  const [recentNotifications, setRecentNotifications] = React.useState<
    Array<{ id: string; title: string; message: string; href: string; readAt: string | null; createdAt: string }>
  >([])

  const sessionUser = session?.user as
    | { id?: string; name?: string | null; email?: string | null; role?: Role }
    | undefined

  const activeRole: Role = sessionUser?.role ?? "REPORTER"
  const navGroups = React.useMemo(() => getVisibleNavGroups(activeRole), [activeRole])

  // Keyboard shortcut Ctrl/Cmd + K
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setIsCommandOpen((prev) => !prev)
      }
      if (e.key === "Escape") {
        setMobileOpen(false)
        setProfileMenuOpen(false)
        setNotifMenuOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const refreshNotifications = React.useCallback(async () => {
    if (!sessionUser?.id) return
    try {
      const res = await fetch("/api/v1/notifications?pageSize=6")
      if (!res.ok) return
      const data = await res.json()
      setNotificationCount(data.unreadCount ?? 0)
      setRecentNotifications(data.items || [])
    } catch {
      // Ignore transient network errors
    }
  }, [sessionUser?.id])

  // Refresh notifications on mount, route navigation, and window focus (no aggressive polling)
  React.useEffect(() => {
    void refreshNotifications()
  }, [refreshNotifications, pathname])

  React.useEffect(() => {
    const onFocus = () => void refreshNotifications()
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [refreshNotifications])

  const breadcrumbs = React.useMemo(() => {
    const segments = (pathname || "/").split("/").filter(Boolean)
    const crumbs = [{ label: "Home", href: "/" }]
    let cumulative = ""
    for (const seg of segments) {
      cumulative += `/${seg}`
      let label = seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, " ")
      if (seg === "new") label = "New Report"
      if (seg.length > 20) label = "Details"
      crumbs.push({ label, href: cumulative })
    }
    return crumbs
  }, [pathname])

  const initials = getInitials(sessionUser?.name, sessionUser?.email)

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <CommandPalette
        isOpen={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        userRole={activeRole}
      />
      <OnboardingTour role={activeRole} isAuthenticated={Boolean(sessionUser?.id)} />

      {/* DESKTOP SIDEBAR */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:border-r lg:border-border lg:bg-card z-30 transition-all duration-200 ease-in-out",
          isSidebarCollapsed ? "lg:w-20" : "lg:w-64"
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Wrench className="h-5 w-5" />
            </div>
            {!isSidebarCollapsed && (
              <div className="flex flex-col">
                <span className="text-base font-bold leading-tight text-foreground">CampusFixIt</span>
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                  {activeRole.replace("_", " ")}
                </span>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
            aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isSidebarCollapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 space-y-4 px-2.5 py-4 overflow-y-auto" aria-label="Sidebar Navigation">
          {navGroups.map((group) => {
            const groupCollapsed = !isSidebarCollapsed && collapsedGroups.includes(group.id)
            return (
              <div key={group.id} className="space-y-1">
                {!isSidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={!groupCollapsed}
                    className="flex w-full items-center justify-between px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground"
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-3 w-3 transition-transform",
                        groupCollapsed && "-rotate-90"
                      )}
                    />
                  </button>
                )}
                {!groupCollapsed &&
                  group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon]
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/admin" &&
                        item.href !== "/community" &&
                        pathname?.startsWith(`${item.href}/`))

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        title={isSidebarCollapsed ? item.label : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex items-center rounded-lg text-xs font-semibold transition-colors min-h-[38px]",
                          isSidebarCollapsed ? "justify-center p-2.5" : "justify-between px-3 py-2",
                          isActive
                            ? "bg-primary text-primary-foreground font-bold shadow-xs"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              isActive ? "text-primary-foreground" : "text-muted-foreground"
                            )}
                          />
                          {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </div>
                        {!isSidebarCollapsed && item.href === "/notifications" && notificationCount > 0 && (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                              isActive
                                ? "bg-primary-foreground/20 text-primary-foreground"
                                : "bg-primary/10 text-primary"
                            )}
                          >
                            {notificationCount}
                          </span>
                        )}
                      </Link>
                    )
                  })}
              </div>
            )
          })}
        </nav>

        {/* Sidebar Footer User Card */}
        <div className="border-t border-border p-3 bg-muted/20">
          {sessionUser ? (
            <div className={cn("flex items-center", isSidebarCollapsed ? "justify-center" : "gap-2.5")}>
              <Link
                href="/profile"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-bold text-primary text-xs hover:bg-primary/20 transition-colors"
                title={sessionUser.name ?? "My Profile"}
              >
                {initials}
              </Link>
              {!isSidebarCollapsed && (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground leading-tight">
                      {sessionUser.name || "Campus User"}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">{sessionUser.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-md hover:bg-muted"
                    title="Sign Out"
                    aria-label="Sign Out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          ) : (
            <Button asChild size="sm" className="w-full text-xs">
              <Link href="/login">Sign In</Link>
            </Button>
          )}
        </div>
      </aside>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="App Navigation">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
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
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-2 text-muted-foreground hover:text-foreground"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 flex-1 space-y-4 overflow-y-auto" aria-label="Mobile Sidebar Navigation">
              {navGroups.map((group) => (
                <div key={group.id} className="space-y-1">
                  <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </div>
                  {group.items.map((item) => {
                    const Icon = ICON_MAP[item.icon]
                    const isActive = pathname === item.href
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              ))}
            </nav>

            {sessionUser && (
              <div className="border-t border-border pt-3 mt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full min-h-[44px] gap-2 text-xs"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MAIN CONTENT SHELL */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-all duration-200 ease-in-out",
          isSidebarCollapsed ? "lg:pl-20" : "lg:pl-64"
        )}
      >
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/85 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-foreground hover:bg-muted"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground overflow-x-auto whitespace-nowrap" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1
                return (
                  <React.Fragment key={crumb.href}>
                    {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />}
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

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg border border-border bg-muted/40 hover:bg-muted text-xs text-muted-foreground transition-colors"
              aria-label="Open global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search...</span>
              <kbd className="ml-1 px-1.5 py-0.5 text-[10px] font-mono rounded border border-border bg-card">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Notification Bell + Dropdown Preview */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifMenuOpen((prev) => !prev)
                  setProfileMenuOpen(false)
                }}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Notifications"
                aria-expanded={notifMenuOpen}
                aria-haspopup="menu"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {notificationCount > 99 ? "99+" : notificationCount}
                  </span>
                )}
              </button>

              {notifMenuOpen && (
                <div
                  role="menu"
                  aria-label="Recent notifications"
                  className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-card p-2 shadow-xl z-40"
                >
                  <div className="flex items-center justify-between px-2.5 py-2 border-b border-border">
                    <span className="text-xs font-bold text-foreground">
                      Notifications {notificationCount > 0 ? `(${notificationCount} unread)` : ""}
                    </span>
                    {notificationCount > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/v1/notifications", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "mark_all_read" }),
                          })
                          await refreshNotifications()
                        }}
                        className="text-[11px] font-semibold text-primary hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-border/60">
                    {recentNotifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-muted-foreground">
                        No notifications yet.
                      </div>
                    ) : (
                      recentNotifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.href}
                          onClick={async () => {
                            setNotifMenuOpen(false)
                            if (!n.readAt) {
                              await fetch(`/api/v1/notifications/${n.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ read: true }),
                              })
                              void refreshNotifications()
                            }
                          }}
                          className={cn(
                            "block px-2.5 py-2.5 hover:bg-muted/60 transition-colors",
                            !n.readAt && "bg-primary/5"
                          )}
                        >
                          <div className="flex items-center gap-1.5">
                            {!n.readAt && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                            <p className="text-xs font-semibold text-foreground truncate">{n.title}</p>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{n.message}</p>
                        </Link>
                      ))
                    )}
                  </div>

                  <div className="border-t border-border pt-1.5 mt-1">
                    <Link
                      href="/notifications"
                      onClick={() => setNotifMenuOpen(false)}
                      className="block w-full rounded-lg py-2 text-center text-xs font-semibold text-primary hover:bg-muted"
                    >
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/contact"
              className="hidden md:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Help and Support"
              title="Help & Support"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>

            <ThemeToggle />

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                  {initials}
                </span>
                <span className="hidden md:inline max-w-[110px] truncate">
                  {sessionUser?.name || "Account"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-xl z-40"
                >
                  {sessionUser && (
                    <div className="px-3 py-2 border-b border-border mb-1">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {sessionUser.name || "Campus User"}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">{sessionUser.email}</p>
                    </div>
                  )}
                  <Link
                    href="/profile"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    href="/settings"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <Settings className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Settings</span>
                  </Link>
                  <Link
                    href="/contact"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Help & Support</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false)
                      triggerOnboardingRestart()
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <Info className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Restart Walkthrough</span>
                  </button>
                  <Link
                    href="/about"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    <Info className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>About CampusFixIt</span>
                  </Link>
                  <div className="my-1 border-t border-border" />
                  {sessionUser ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => signOut({ callbackUrl: "/login" })}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  ) : (
                    <Link
                      href="/login"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                    >
                      <span>Sign In</span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 pb-20 lg:pb-6 sm:px-6 lg:px-8">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile Quick Navigation"
          className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden items-center justify-around border-t border-border bg-card/95 backdrop-blur-md px-2 py-1"
        >
          {[
            { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
            { href: "/report/new", label: "Report", icon: PlusCircle },
            { href: "/my-reports", label: "Reports", icon: FileText },
            { href: "/community", label: "Feed", icon: MessageSquareShare },
          ].map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-h-[44px] min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
