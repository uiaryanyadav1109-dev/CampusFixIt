"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  PlusCircle,
  FileText,
  ListTodo,
  Shield,
  BarChart3,
  MessageSquareShare,
  LayoutDashboard,
  Bell,
  Settings,
  User,
  HelpCircle,
  Wrench,
  MapPin,
  X,
  ArrowRight,
  Loader2,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface CommandAction {
  id: string
  title: string
  subtitle?: string
  icon: React.ComponentType<{ className?: string }>
  href: string
  roles?: string[]
}

interface SearchReportResult {
  id: string
  ticketNo: string
  status: string
  description: string
  category: { name: string }
  location: { building: string; room: string }
}

interface SearchPostResult {
  id: string
  title: string
  category: string
  building: string
}

interface SearchLocationResult {
  id: string
  building: string
  floor: string
  room: string
}

const COMMAND_ACTIONS: CommandAction[] = [
  {
    id: "dashboard",
    title: "Open Dashboard",
    subtitle: "Overview of your reports and campus activity",
    icon: LayoutDashboard,
    href: "/dashboard",
  },
  {
    id: "new-report",
    title: "Report New Campus Damage",
    subtitle: "File a repair request with photo and room location",
    icon: PlusCircle,
    href: "/report/new",
  },
  {
    id: "my-reports",
    title: "View My Submitted Reports",
    subtitle: "Check ticket resolution status and history",
    icon: FileText,
    href: "/my-reports",
  },
  {
    id: "notifications",
    title: "Notifications",
    subtitle: "View recent status updates and comments",
    icon: Bell,
    href: "/notifications",
  },
  {
    id: "campus-feed",
    title: "Open Campus Discussions Feed",
    subtitle: "Browse campus posts, likes & comments",
    icon: MessageSquareShare,
    href: "/community",
  },
  {
    id: "staff-dashboard",
    title: "Staff Overview Dashboard",
    subtitle: "Maintenance workload summary and priorities",
    icon: Wrench,
    href: "/staff/dashboard",
    roles: ["STAFF", "ADMIN", "SUPER_ADMIN"],
  },
  {
    id: "staff-tasks",
    title: "Open Maintenance Staff Tasks",
    subtitle: "Assigned repairs, resolution evidence and notes",
    icon: ListTodo,
    href: "/staff/tasks",
    roles: ["STAFF", "ADMIN", "SUPER_ADMIN"],
  },
  {
    id: "admin-triage",
    title: "Admin Triage Dashboard",
    subtitle: "Verify, reject and assign tickets to technicians",
    icon: Shield,
    href: "/admin",
    roles: ["ADMIN", "SUPER_ADMIN"],
  },
  {
    id: "admin-analytics",
    title: "Operational Analytics & SLA Metrics",
    subtitle: "Resolution velocity, hotspots & SLA compliance",
    icon: BarChart3,
    href: "/admin/analytics",
    roles: ["ADMIN", "SUPER_ADMIN"],
  },
  {
    id: "profile",
    title: "My Profile",
    subtitle: "Manage your name, campus ID, and activity",
    icon: User,
    href: "/profile",
  },
  {
    id: "settings",
    title: "Settings Center",
    subtitle: "Appearance, notifications, security & accessibility",
    icon: Settings,
    href: "/settings",
  },
  {
    id: "help",
    title: "Help & Support",
    subtitle: "FAQs, guides, and troubleshooting",
    icon: HelpCircle,
    href: "/contact",
  },
]

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  userRole?: string
}

export function CommandPalette({ isOpen, onClose, userRole = "REPORTER" }: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const [searching, setSearching] = React.useState(false)
  const [searchResults, setSearchResults] = React.useState<{
    reports: SearchReportResult[]
    posts: SearchPostResult[]
    locations: SearchLocationResult[]
  }>({ reports: [], posts: [], locations: [] })
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  React.useEffect(() => {
    if (!isOpen) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleEsc)
    return () => window.removeEventListener("keydown", handleEsc)
  }, [isOpen, onClose])

  React.useEffect(() => {
    const trimmed = query.trim()
    if (!isOpen || trimmed.length < 2) {
      return
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true)
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(trimmed)}`)
        if (res.ok) {
          const data = await res.json()
          setSearchResults({
            reports: data.reports || [],
            posts: data.posts || [],
            locations: data.locations || [],
          })
        }
      } catch {
        // Ignore transient search errors
      } finally {
        setSearching(false)
      }
    }, 220)

    return () => clearTimeout(timer)
  }, [query, isOpen])

  const filteredActions = React.useMemo(() => {
    return COMMAND_ACTIONS.filter((action) => {
      if (action.roles && !action.roles.includes(userRole)) {
        return false
      }
      if (!query.trim()) return true
      const q = query.toLowerCase()
      return (
        action.title.toLowerCase().includes(q) ||
        (action.subtitle && action.subtitle.toLowerCase().includes(q))
      )
    })
  }, [query, userRole])

  const handleSelect = (href: string) => {
    onClose()
    router.push(href)
  }

  if (!isOpen) return null

  const hasLiveResults =
    searchResults.reports.length > 0 ||
    searchResults.posts.length > 0 ||
    searchResults.locations.length > 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search and Command Palette"
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 border-b border-border bg-muted/20">
          {searching ? (
            <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
          ) : (
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tickets, posts, locations, or commands..."
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-2">
          {searchResults.reports.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Matching Reports
              </div>
              {searchResults.reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => handleSelect(`/reports/${rep.id}`)}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg text-left text-xs hover:bg-muted transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {rep.ticketNo} · {rep.category.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {rep.location.building} {rep.location.room} · {rep.status}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          )}

          {searchResults.posts.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Community Posts
              </div>
              {searchResults.posts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => handleSelect(`/community/${post.id}`)}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg text-left text-xs hover:bg-muted transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MessageSquareShare className="h-4 w-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">{post.title}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {post.category} · {post.building}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </button>
              ))}
            </div>
          )}

          {searchResults.locations.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Campus Locations
              </div>
              {searchResults.locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => handleSelect("/report/new")}
                  className="w-full flex items-center justify-between p-2.5 rounded-lg text-left text-xs hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MapPin className="h-4 w-4 text-primary shrink-0" />
                    <p className="font-medium text-foreground truncate">
                      {loc.building} · {loc.floor} · {loc.room}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">Report here</span>
                </button>
              ))}
            </div>
          )}

          <div>
            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Navigation & Quick Actions
            </div>
            {filteredActions.length === 0 && !hasLiveResults ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No matching actions or records found for &quot;{query}&quot;
              </div>
            ) : (
              filteredActions.map((action) => {
                const Icon = action.icon
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => handleSelect(action.href)}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg text-left text-xs hover:bg-muted transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{action.title}</p>
                        {action.subtitle && (
                          <p className="text-[11px] text-muted-foreground truncate">{action.subtitle}</p>
                        )}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/40 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Shortcut:</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[9px]">Ctrl/⌘ + K</kbd>
          </div>
          <span>CampusFixIt Search</span>
        </div>
      </div>
    </div>
  )
}
