"use client"

import * as React from "react"
import Link from "next/link"
import {
  Wrench,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ListTodo,
  ArrowRight,
  Play,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { EmptyState } from "@/components/EmptyState"

interface StaffTaskSummary {
  id: string
  ticketNo: string
  priority: PriorityType
  status: ReportStatusType
  description: string
  createdAt: string
  dueAt: string | null
  isOverdue: boolean
  category: { name: string }
  location: { building: string; floor: string; room: string }
}

export default function StaffDashboardPage() {
  const [tasks, setTasks] = React.useState<StaffTaskSummary[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    fetch("/api/v1/staff/tasks?pageSize=100")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(res.status === 403 ? "Access restricted to maintenance staff." : "Failed to load tasks.")
        }
        return res.json()
      })
      .then((data) => {
        if (active) setTasks(data.items || [])
      })
      .catch((err: Error) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const assignedCount = tasks.filter((t) => t.status === "ASSIGNED").length
  const inProgressCount = tasks.filter((t) => t.status === "IN_PROGRESS").length
  const overdueCount = tasks.filter((t) => t.isOverdue).length
  const completedCount = tasks.filter((t) => t.status === "RESOLVED" || t.status === "CLOSED").length

  const criticalCount = tasks.filter((t) => t.priority === "CRITICAL").length
  const highCount = tasks.filter((t) => t.priority === "HIGH").length
  const normalCount = tasks.filter((t) => t.priority === "NORMAL").length
  const lowCount = tasks.filter((t) => t.priority === "LOW").length

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Overview"
        description="Monitor assigned maintenance work orders, SLA deadlines, and priority breakdown."
      >
        <Button asChild className="gap-2">
          <Link href="/staff/tasks">
            <ListTodo className="h-4 w-4" />
            <span>Open My Tasks</span>
          </Link>
        </Button>
      </PageHeader>

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5 text-sm text-rose-600">{error}</Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">New Assignments</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : assignedCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-primary" />
                <span>Ready to start</span>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">In Progress</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : inProgressCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Play className="h-3.5 w-3.5 text-blue-600" />
                <span>Active repairs</span>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Overdue SLA</CardDescription>
                <CardTitle className="text-2xl font-bold text-rose-600">{loading ? "—" : overdueCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                <span>Requires urgent attention</span>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs">Completed</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : completedCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Resolved or closed</span>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2 border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base font-bold">Priority Queue</CardTitle>
                  <CardDescription className="text-xs">Recent tasks requiring action</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
                  <Link href="/staff/tasks">
                    <span>Manage all</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((n) => (
                      <div key={n} className="h-16 rounded-lg bg-muted animate-pulse" />
                    ))}
                  </div>
                ) : tasks.length === 0 ? (
                  <EmptyState
                    icon={Wrench}
                    title="No assigned tasks"
                    description="Assigned maintenance tickets will appear here once dispatched by an administrator."
                  />
                ) : (
                  <div className="space-y-3">
                    {tasks.slice(0, 6).map((task) => (
                      <Link
                        key={task.id}
                        href={`/reports/${task.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5 hover:bg-muted/50 transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-primary">{task.ticketNo}</span>
                            <PriorityBadge priority={task.priority} />
                            {task.isOverdue && (
                              <span className="text-[10px] font-bold text-rose-600 uppercase">Overdue</span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {task.category.name} · {task.location.building} {task.location.room}
                          </p>
                        </div>
                        <StatusChip status={task.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span>Priority Breakdown</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex justify-between rounded-lg border border-border p-3">
                  <span className="font-medium text-rose-600">Critical</span>
                  <span className="font-bold">{criticalCount}</span>
                </div>
                <div className="flex justify-between rounded-lg border border-border p-3">
                  <span className="font-medium text-amber-600">High</span>
                  <span className="font-bold">{highCount}</span>
                </div>
                <div className="flex justify-between rounded-lg border border-border p-3">
                  <span className="font-medium text-foreground">Normal</span>
                  <span className="font-bold">{normalCount}</span>
                </div>
                <div className="flex justify-between rounded-lg border border-border p-3">
                  <span className="font-medium text-muted-foreground">Low</span>
                  <span className="font-bold">{lowCount}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
