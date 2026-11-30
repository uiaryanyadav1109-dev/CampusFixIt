"use client"

import * as React from "react"
import { ScrollText, Search } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { EmptyState } from "@/components/EmptyState"

interface AuditItem {
  id: string
  action: string
  entity: string
  entityId: string
  metadata: Record<string, unknown> | null
  createdAt: string
  actor: {
    id: string
    name: string
    email: string
    role: string
  } | null
}

export default function AdminAuditLogsPage() {
  const [items, setItems] = React.useState<AuditItem[]>([])
  const [actionFilter, setActionFilter] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setLoading(true)
        const qs = actionFilter.trim()
          ? `?action=${encodeURIComponent(actionFilter.trim())}&pageSize=50`
          : "?pageSize=50"
        const res = await fetch(`/api/v1/audit${qs}`)
        if (!res.ok) {
          throw new Error(
            res.status === 403 ? "Super Admin privileges required to view audit logs." : "Failed to load audit logs."
          )
        }
        const data = await res.json()
        setItems(data.items || [])
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load audit logs")
      } finally {
        setLoading(false)
      }
    }, 200)
    return () => clearTimeout(timer)
  }, [actionFilter])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security & Audit Logs"
        description="Immutable administrative, workflow, and authentication audit trail (Super Admin only)."
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          placeholder="Filter by action (e.g. report.status_changed, user.)..."
          className="pl-9"
          aria-label="Filter audit logs by action"
        />
      </div>

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5 text-sm text-rose-600">{error}</Card>
      ) : loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No audit entries found"
          description="Recorded administrative and workflow events will appear here."
        />
      ) : (
        <Card className="border-border bg-card overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Entity</th>
                  <th className="px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">{item.actor?.name || "System"}</div>
                      <div className="text-[11px] text-muted-foreground">{item.actor?.email || "cron/auto"}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-primary font-semibold">{item.action}</td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-foreground">{item.entity}</span>
                      <span className="block text-[10px] font-mono text-muted-foreground truncate max-w-[140px]">
                        {item.entityId}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground max-w-xs truncate">
                      {item.metadata ? JSON.stringify(item.metadata) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
