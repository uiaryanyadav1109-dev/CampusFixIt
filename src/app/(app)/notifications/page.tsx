"use client"

import * as React from "react"
import Link from "next/link"
import {
  Bell,
  CheckCheck,
  MessageSquare,
  ArrowRight,
  Settings,
  Trash2,
  Check,
  AlertTriangle,
  Shield,
  Wrench,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"
import { cn } from "@/lib/utils"

type NotificationCategory = "REPORT" | "STAFF" | "COMMUNITY" | "ADMIN" | "SECURITY"

interface NotificationRecord {
  id: string
  category: NotificationCategory
  type: string
  title: string
  message: string
  href: string
  readAt: string | null
  createdAt: string
}

const CATEGORY_FILTERS: Array<{ id: "ALL" | NotificationCategory; label: string }> = [
  { id: "ALL", label: "All Categories" },
  { id: "REPORT", label: "Reports" },
  { id: "STAFF", label: "Staff" },
  { id: "COMMUNITY", label: "Community" },
  { id: "ADMIN", label: "Admin" },
  { id: "SECURITY", label: "Security" },
]

function getCategoryIcon(category: NotificationCategory) {
  switch (category) {
    case "COMMUNITY":
      return MessageSquare
    case "STAFF":
      return Wrench
    case "SECURITY":
    case "ADMIN":
      return Shield
    default:
      return Bell
  }
}

export default function NotificationsPage() {
  const [items, setItems] = React.useState<NotificationRecord[]>([])
  const [unreadCount, setUnreadCount] = React.useState(0)
  const [total, setTotal] = React.useState(0)
  const [page, setPage] = React.useState(1)
  const pageSize = 20

  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [category, setCategory] = React.useState<"ALL" | NotificationCategory>("ALL")
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [actingId, setActingId] = React.useState<string | null>(null)

  const loadNotifications = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      })
      if (unreadOnly) params.set("unreadOnly", "true")
      if (category !== "ALL") params.set("category", category)

      const res = await fetch(`/api/v1/notifications?${params.toString()}`)
      if (!res.ok) throw new Error("Unable to load notifications.")
      const data = await res.json()
      setItems(data.items || [])
      setUnreadCount(data.unreadCount ?? 0)
      setTotal(data.total ?? 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notifications.")
    } finally {
      setLoading(false)
    }
  }, [page, unreadOnly, category])

  React.useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  const handleMarkRead = async (id: string, read: boolean) => {
    setActingId(id)
    try {
      const res = await fetch(`/api/v1/notifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read }),
      })
      if (res.ok) {
        await loadNotifications()
      }
    } finally {
      setActingId(null)
    }
  }

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/v1/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_all_read" }),
      })
      if (res.ok) {
        await loadNotifications()
      }
    } catch {
      setError("Failed to mark all notifications as read.")
    }
  }

  const handleDelete = async (id: string) => {
    setActingId(id)
    try {
      const res = await fetch(`/api/v1/notifications/${id}`, { method: "DELETE" })
      if (res.ok) {
        await loadNotifications()
      }
    } finally {
      setActingId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Persistent activity alerts for your reports, assignments, community replies, and security notices."
      >
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={unreadCount === 0}
            onClick={handleMarkAllRead}
            className="min-h-[40px] gap-1.5 text-xs"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark all read</span>
          </Button>
          <Button asChild variant="outline" size="sm" className="min-h-[40px] gap-1.5 text-xs">
            <Link href="/settings">
              <Settings className="h-3.5 w-3.5" />
              <span>Preferences</span>
            </Link>
          </Button>
        </div>
      </PageHeader>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(false)
              setPage(1)
            }}
            className={cn(
              "min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors",
              !unreadOnly
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            )}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setUnreadOnly(true)
              setPage(1)
            }}
            className={cn(
              "min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors",
              unreadOnly
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            )}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id)
                setPage(1)
              }}
              className={cn(
                "min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors",
                category === cat.id
                  ? "bg-primary/10 text-primary border-primary/30"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadNotifications()}>
            Retry
          </Button>
        </Card>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? "You're all caught up" : "No notifications yet"}
          description="Ticket status updates, staff assignments, and community replies will appear here."
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => {
              const isUnread = !item.readAt
              const Icon = getCategoryIcon(item.category)
              return (
                <Card
                  key={item.id}
                  className={cn(
                    "border-border transition-colors",
                    isUnread ? "bg-card border-primary/35" : "bg-card/70"
                  )}
                >
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary mt-0.5">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isUnread && <span className="h-2 w-2 rounded-full bg-primary shrink-0" aria-label="Unread" />}
                          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            {item.category}
                          </span>
                          <p className="text-sm font-semibold text-foreground truncate">{item.title}</p>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">{item.message}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(item.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={actingId === item.id}
                        onClick={() => void handleMarkRead(item.id, isUnread)}
                        className="h-9 text-xs gap-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{isUnread ? "Mark read" : "Mark unread"}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={actingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        className="h-9 text-xs text-rose-600 hover:text-rose-700"
                        aria-label="Dismiss notification"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-9 gap-1 text-xs"
                        onClick={() => {
                          if (isUnread) void handleMarkRead(item.id, true)
                        }}
                      >
                        <Link href={item.href}>
                          <span>Open</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4 text-xs">
              <span className="text-muted-foreground">
                Page {page} of {totalPages} ({total} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
