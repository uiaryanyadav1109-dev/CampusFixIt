"use client"

import * as React from "react"
import Link from "next/link"
import { 
  Wrench, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Camera, 
  ArrowRight,
  Check
} from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { PageHeader } from "@/components/PageHeader"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { EmptyState } from "@/components/EmptyState"
import { MOCK_REPORTS, type MockReportDetail } from "@/lib/mock-data"

export default function StaffTasksPage() {
  const [tasks, setTasks] = React.useState<MockReportDetail[]>(MOCK_REPORTS)
  const [filterTab, setFilterTab] = React.useState<"ALL" | "IN_PROGRESS" | "ASSIGNED" | "RESOLVED">("ALL")
  
  // Resolution Dialog state
  const [resolvingTaskId, setResolvingTaskId] = React.useState<string | null>(null)
  const [resolutionNote, setResolutionNote] = React.useState("")
  const [hasAfterPhoto, setHasAfterPhoto] = React.useState(false)

  const handleStartWork = (taskId: string) => {
    setTasks(
      tasks.map((t) => {
        if (t.id === taskId) {
          return {
            ...t,
            status: "IN_PROGRESS" as ReportStatusType,
            history: [
              ...t.history,
              {
                id: `h-${Date.now()}`,
                fromStatus: t.status,
                toStatus: "IN_PROGRESS" as ReportStatusType,
                actorName: "Ramesh Kumar",
                actorRole: "Staff",
                timestamp: "Just now",
                note: "Work started by staff.",
              },
            ],
          }
        }
        return t
      })
    )
  }

  const handleConfirmResolve = () => {
    if (!resolvingTaskId) return
    setTasks(
      tasks.map((t) => {
        if (t.id === resolvingTaskId) {
          return {
            ...t,
            status: "RESOLVED" as ReportStatusType,
            history: [
              ...t.history,
              {
                id: `h-${Date.now()}`,
                fromStatus: t.status,
                toStatus: "RESOLVED" as ReportStatusType,
                actorName: "Ramesh Kumar",
                actorRole: "Staff",
                timestamp: "Just now",
                note: resolutionNote.trim() || "Maintenance work completed and verified.",
              },
            ],
            photos: hasAfterPhoto
              ? [
                  ...t.photos,
                  {
                    id: `ph-after-${Date.now()}`,
                    url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80",
                    kind: "AFTER" as const,
                    caption: "Work completed successfully",
                  },
                ]
              : t.photos,
          }
        }
        return t
      })
    )
    setResolvingTaskId(null)
    setResolutionNote("")
    setHasAfterPhoto(false)
  }

  const filteredTasks = tasks.filter((t) => {
    if (filterTab === "ALL") return true
    return t.status === filterTab
  })

  // Summary counts
  const totalCount = tasks.length
  const inProgressCount = tasks.filter((t) => t.status === "IN_PROGRESS").length
  const assignedCount = tasks.filter((t) => t.status === "ASSIGNED").length
  const resolvedCount = tasks.filter((t) => t.status === "RESOLVED").length

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Maintenance Work Orders"
          description="View your assigned repair jobs, start work, and submit resolution proofs."
        />

        {/* Quick Metric Cards */}
        <div className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="p-4 border-border">
            <span className="text-xs font-semibold text-muted-foreground">Total Work Orders</span>
            <p className="mt-1 text-2xl font-bold text-foreground">{totalCount}</p>
          </Card>
          <Card className="p-4 border-border">
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">In Progress</span>
            <p className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">{inProgressCount}</p>
          </Card>
          <Card className="p-4 border-border">
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">Pending Start</span>
            <p className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">{assignedCount}</p>
          </Card>
          <Card className="p-4 border-border">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Resolved</span>
            <p className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{resolvedCount}</p>
          </Card>
        </div>

        {/* Filter Tabs */}
        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Task status tabs">
          {[
            { id: "ALL", label: `All Tasks (${totalCount})` },
            { id: "ASSIGNED", label: `Pending (${assignedCount})` },
            { id: "IN_PROGRESS", label: `In Progress (${inProgressCount})` },
            { id: "RESOLVED", label: `Completed (${resolvedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={filterTab === tab.id}
              onClick={() => setFilterTab(tab.id as typeof filterTab)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                filterTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Task Cards Grid */}
        {filteredTasks.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No tasks in this view"
            description="All clear! There are no tasks matching your selected filter."
            actionLabel="View all tasks"
            onAction={() => setFilterTab("ALL")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredTasks.map((task) => (
              <Card key={task.id} className="flex flex-col justify-between border-border bg-card shadow-xs">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold text-muted-foreground">
                        {task.ticketNo}
                      </span>
                      <CardTitle className="text-base font-bold text-foreground mt-0.5">
                        {task.category}
                      </CardTitle>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusChip status={task.status} />
                      <PriorityBadge priority={task.priority} />
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3 pb-3 text-xs">
                  <p className="line-clamp-2 text-muted-foreground leading-relaxed">
                    {task.description}
                  </p>

                  <div className="space-y-1.5 rounded-md bg-muted/40 p-2.5 border border-border/50">
                    <div className="flex items-center gap-1.5 text-foreground font-medium">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{task.building} • {task.floor} • {task.room}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>Due: <strong className="text-foreground">{task.dueAt}</strong></span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between gap-2 border-t border-border/50 pt-3">
                  <Button variant="ghost" size="sm" asChild className="text-xs">
                    <Link href={`/reports/${task.id}`}>
                      <span>Details</span>
                      <ArrowRight className="ml-1 h-3.5 w-3.5" />
                    </Link>
                  </Button>

                  {task.status === "ASSIGNED" && (
                    <Button
                      size="sm"
                      onClick={() => handleStartWork(task.id)}
                      className="gap-1.5 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>Start Work</span>
                    </Button>
                  )}

                  {task.status === "IN_PROGRESS" && (
                    <Button
                      size="sm"
                      onClick={() => setResolvingTaskId(task.id)}
                      className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Mark Resolved</span>
                    </Button>
                  )}

                  {task.status === "RESOLVED" && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <Check className="h-4 w-4" />
                      <span>Completed</span>
                    </span>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        {/* Resolution Modal */}
        {resolvingTaskId && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="resolve-modal-title"
          >
            <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-2xl border border-border">
              <h3 id="resolve-modal-title" className="text-lg font-bold text-foreground">
                Mark Issue as Resolved
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Document what repairs were carried out and attach a completion photo.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="res-note" className="text-xs font-semibold text-foreground">
                    Resolution Notes
                  </label>
                  <Textarea
                    id="res-note"
                    placeholder="E.g. Replaced leaking valve, tested flow, cleaned floor."
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    rows={3}
                    className="mt-1 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Completion &ldquo;After&rdquo; Photo
                  </label>
                  <button
                    type="button"
                    onClick={() => setHasAfterPhoto(!hasAfterPhoto)}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-3 text-xs font-medium transition-colors ${
                      hasAfterPhoto
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                    }`}
                  >
                    <Camera className="h-4 w-4" />
                    <span>{hasAfterPhoto ? "✓ Photo attached (after_repair.jpg)" : "+ Add After-Repair Photo"}</span>
                  </button>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setResolvingTaskId(null)
                    setResolutionNote("")
                    setHasAfterPhoto(false)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleConfirmResolve}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Confirm Resolution
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
