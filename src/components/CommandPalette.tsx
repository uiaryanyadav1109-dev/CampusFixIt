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
  Home,
  X,
  ArrowRight,
  Sparkles,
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

const COMMAND_ACTIONS: CommandAction[] = [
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
    id: "campus-feed",
    title: "Open Campus Discussions Feed",
    subtitle: "Browse student reports, community likes & comments",
    icon: MessageSquareShare,
    href: "/community",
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
    subtitle: "Verify, reject and assign tickets to technician queues",
    icon: Shield,
    href: "/admin/reports",
    roles: ["ADMIN", "SUPER_ADMIN"],
  },
  {
    id: "analytics",
    title: "Operational Analytics & SLA Metrics",
    subtitle: "First response times, resolution velocity & charts",
    icon: BarChart3,
    href: "/admin/analytics",
    roles: ["ADMIN", "SUPER_ADMIN"],
  },
  {
    id: "overview",
    title: "System Overview",
    subtitle: "Return to platform home",
    icon: Home,
    href: "/",
  },
]

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  userRole?: string
}

export function CommandPalette({ isOpen, onClose, userRole = "STAFF" }: CommandPaletteProps) {
  const router = useRouter()
  const [query, setQuery] = React.useState("")
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50)
    } else {
      setQuery("")
    }
  }, [isOpen])

  // Filter actions based on role and query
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-card shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 border-b border-border bg-muted/20">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, page, or search tickets... (Esc to close)"
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Results List */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Navigation & Quick Actions
          </div>
          {filteredActions.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No matching actions found for &quot;{query}&quot;
            </div>
          ) : (
            filteredActions.map((action) => {
              const Icon = action.icon
              return (
                <button
                  key={action.id}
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

        {/* Footer Shortcut Hints */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/40 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Tip:</span> Press{" "}
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[9px]">⌘K</kbd> or{" "}
            <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[9px]">Ctrl+K</kbd> anywhere
          </div>
          <span>Campus Operations</span>
        </div>
      </div>
    </div>
  )
}
