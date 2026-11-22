"use client"

import * as React from "react"
import Link from "next/link"
import {
  Wrench,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  RotateCw,
  MapPin,
  ArrowUpDown,
  ChevronRight,
  X,
  Camera,
  Check,
  Play,
  Send,
} from "lucide-react"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { EmptyState } from "@/components/EmptyState"
import { MOCK_REPORTS, type MockReportDetail } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export default function StaffTasksPage() {
  const [tasks, setTasks] = React.useState<MockReportDetail[]>(MOCK_REPORTS)
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL")
  const [priorityFilter, setPriorityFilter] = React.useState<string>("ALL")
  const [sortBy, setSortBy] = React.useState<"dueAt" | "priority" | "date">("dueAt")
  const [sortAsc, setSortAsc] = React.useState(true)

  // Selected task for detailed inspection
  const [selectedTask, setSelectedTask] = React.useState<MockReportDetail | null>(null)

  // Resolution modal state
  const [resolvingTask, setResolvingTask] = React.useState<MockReportDetail | null>(null)
  const [resolutionNote, setResolutionNote] = React.useState("")
  const [partsReplaced, setPartsReplaced] = React.useState("")
  const [hasAfterPhoto, setHasAfterPhoto] = React.useState(false)

  // Progress update note inside detail modal
  const [progressNote, setProgressNote] = React.useState("")
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  // Handle refresh action
  const handleRefresh = () => {
    setIsRefreshing(true)
    setTimeout(() => {
      setIsRefreshing(false)
      showToast("Work orders refreshed from server.")
    }, 600)
  }

  // Handle Start Work action
  const handleStartWork = (taskId: string) => {
    const updated = tasks.map((t) => {
      if (t.id === taskId) {
        const updatedTask = {
          ...t,
          status: "IN_PROGRESS" as ReportStatusType,
          history: [
            ...t.history,
            {
              id: `h-${Date.now()}`,
              fromStatus: t.status,
              toStatus: "IN_PROGRESS" as ReportStatusType,
              actorName: "Ramesh Kumar",
              actorRole: "Maintenance Staff",
              timestamp: "Just now",
              note: "Work started by technician.",
            },
          ],
        }
        if (selectedTask?.id === taskId) {
          setSelectedTask(updatedTask)
        }
        return updatedTask
      }
      return t
    })
    setTasks(updated)
    showToast("Status transitioned to IN_PROGRESS.")
  }

  // Handle Confirm Resolution
  const handleConfirmResolve = (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolvingTask) return
    if (!resolutionNote.trim()) {
      showToast("Please provide a brief description of the repair.")
      return
    }

    const updated = tasks.map((t) => {
      if (t.id === resolvingTask.id) {
        const fullNote = partsReplaced.trim()
          ? `${resolutionNote.trim()} (Parts Replaced: ${partsReplaced.trim()})`
          : resolutionNote.trim()

        const updatedTask = {
          ...t,
          status: "RESOLVED" as ReportStatusType,
          history: [
            ...t.history,
            {
              id: `h-${Date.now()}`,
              fromStatus: t.status,
              toStatus: "RESOLVED" as ReportStatusType,
              actorName: "Ramesh Kumar",
              actorRole: "Maintenance Staff",
              timestamp: "Just now",
              note: fullNote,
            },
          ],
          photos: hasAfterPhoto
            ? [
                ...t.photos,
                {
                  id: `ph-after-${Date.now()}`,
                  url: "https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=800&q=80",
                  kind: "AFTER" as const,
                  caption: "Repaired fixture with verified leak-free seals.",
                },
              ]
            : t.photos,
        }
        if (selectedTask?.id === resolvingTask.id) {
          setSelectedTask(updatedTask)
        }
        return updatedTask
      }
      return t
    })

    setTasks(updated)
    setResolvingTask(null)
    setResolutionNote("")
    setPartsReplaced("")
    setHasAfterPhoto(false)
    showToast(`Work order ${resolvingTask.ticketNo} marked as RESOLVED.`)
  }

  // Handle Post Progress Note
  const handleAddProgressNote = () => {
    if (!selectedTask || !progressNote.trim()) return
    const updated = tasks.map((t) => {
      if (t.id === selectedTask.id) {
        const updatedTask = {
          ...t,
          history: [
            ...t.history,
            {
              id: `h-${Date.now()}`,
              fromStatus: t.status,
              toStatus: t.status,
              actorName: "Ramesh Kumar",
              actorRole: "Maintenance Staff",
              timestamp: "Just now",
              note: progressNote.trim(),
            },
          ],
        }
        setSelectedTask(updatedTask)
        return updatedTask
      }
      return t
    })
    setTasks(updated)
    setProgressNote("")
    showToast("Progress note added to audit trail.")
  }

  // Summary Metrics
  const totalCount = tasks.length
  const inProgressCount = tasks.filter((t) => t.status === "IN_PROGRESS").length
  const pendingStartCount = tasks.filter((t) => t.status === "ASSIGNED").length
  const resolvedCount = tasks.filter((t) => t.status === "RESOLVED" || t.status === "CLOSED").length

  // Filter and Sort Logic
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.ticketNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.building.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.room.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus =
      statusFilter === "ALL"
        ? true
        : statusFilter === "RESOLVED"
        ? task.status === "RESOLVED" || task.status === "CLOSED"
        : task.status === statusFilter

    const matchesPriority =
      priorityFilter === "ALL" ? true : task.priority === priorityFilter

    return matchesSearch && matchesStatus && matchesPriority
  })

  // Sort
  filteredTasks.sort((a, b) => {
    if (sortBy === "priority") {
      const pWeights = { CRITICAL: 4, HIGH: 3, NORMAL: 2, LOW: 1 }
      return sortAsc
        ? pWeights[b.priority] - pWeights[a.priority]
        : pWeights[a.priority] - pWeights[b.priority]
    }
    return sortAsc
      ? a.ticketNo.localeCompare(b.ticketNo)
      : b.ticketNo.localeCompare(a.ticketNo)
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground shadow-lg animate-in fade-in slide-in-from-bottom-2"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Maintenance Work Orders
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View assigned repair jobs, start work, and submit resolution proofs.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="h-9 gap-2 text-xs font-semibold"
          >
            <RotateCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
            <span>Refresh</span>
          </Button>
          <Button asChild size="sm" className="h-9 gap-2 text-xs font-semibold">
            <Link href="/report/new">
              <Wrench className="h-3.5 w-3.5" />
              <span>Report Issue</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* 4 SUMMARY METRIC CARDS */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Card 1: Total */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Total Work Orders
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <Wrench className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-foreground">{totalCount}</span>
            <span className="text-xs text-muted-foreground">assigned jobs</span>
          </div>
        </div>

        {/* Card 2: In Progress */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              In Progress
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-amber-700 dark:text-amber-400">
              {inProgressCount}
            </span>
            <span className="text-xs text-muted-foreground">actively repairing</span>
          </div>
        </div>

        {/* Card 3: Pending Start */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Pending Start
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <AlertCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-indigo-700 dark:text-indigo-400">
              {pendingStartCount}
            </span>
            <span className="text-xs text-muted-foreground">awaiting technician</span>
          </div>
        </div>

        {/* Card 4: Resolved */}
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Resolved
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
              {resolvedCount}
            </span>
            <span className="text-xs text-muted-foreground">closed & verified</span>
          </div>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by ticket, description, location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            aria-label="Filter work orders by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="ASSIGNED">Pending Start (Assigned)</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved / Closed</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            aria-label="Filter work orders by priority"
          >
            <option value="ALL">All Priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="NORMAL">Normal</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSortAsc(!sortAsc)
              setSortBy("priority")
            }}
            className="h-9 gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Sort: {sortBy === "priority" ? "Priority" : "Ticket"}</span>
          </Button>
        </div>
      </div>

      {/* WORK ORDER LIST (DESKTOP TABLE + MOBILE CARDS) */}
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-[11px] uppercase font-bold text-muted-foreground">
              <tr>
                <th scope="col" className="px-5 py-3.5">Ticket ID</th>
                <th scope="col" className="px-5 py-3.5">Issue & Category</th>
                <th scope="col" className="px-5 py-3.5">Campus Location</th>
                <th scope="col" className="px-5 py-3.5">Priority</th>
                <th scope="col" className="px-5 py-3.5">Assigned / Due</th>
                <th scope="col" className="px-5 py-3.5">Status</th>
                <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {filteredTasks.map((task) => (
                <tr
                  key={task.id}
                  className="hover:bg-muted/20 transition-colors cursor-pointer"
                  onClick={() => setSelectedTask(task)}
                >
                  <td className="px-5 py-4 font-mono font-bold text-foreground whitespace-nowrap">
                    {task.ticketNo}
                  </td>
                  <td className="px-5 py-4 max-w-xs">
                    <p className="font-semibold text-foreground truncate">{task.description}</p>
                    <span className="text-[11px] font-medium text-muted-foreground">{task.category}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                      <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{task.building}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{task.room}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <PriorityBadge priority={task.priority} />
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <div className="font-medium text-foreground">{task.createdAt}</div>
                    <span className="text-[11px] text-muted-foreground">Due: {task.dueAt}</span>
                  </td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    <StatusChip status={task.status} />
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5">
                      {task.status === "ASSIGNED" && (
                        <Button
                          size="sm"
                          onClick={() => handleStartWork(task.id)}
                          className="h-7 text-xs gap-1 font-semibold"
                        >
                          <Play className="h-3 w-3" />
                          <span>Start Work</span>
                        </Button>
                      )}
                      {task.status === "IN_PROGRESS" && (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => setResolvingTask(task)}
                          className="h-7 text-xs gap-1 font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                          <Check className="h-3 w-3" />
                          <span>Resolve</span>
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedTask(task)}
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                        aria-label={`View details for ticket ${task.ticketNo}`}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredTasks.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <EmptyState
                      title="No Work Orders Found"
                      description="No maintenance tasks match your active filter criteria."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card List View */}
        <div className="md:hidden divide-y divide-border">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="p-4 hover:bg-muted/20 transition-colors"
              onClick={() => setSelectedTask(task)}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-foreground">{task.ticketNo}</span>
                <StatusChip status={task.status} />
              </div>
              <p className="mt-2 text-xs font-semibold text-foreground line-clamp-2">
                {task.description}
              </p>
              <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  <span>{task.building} — {task.room}</span>
                </div>
                <PriorityBadge priority={task.priority} />
              </div>
              <div className="mt-3 flex items-center justify-between pt-2 border-t border-border/60">
                <span className="text-[10px] text-muted-foreground">Due: {task.dueAt}</span>
                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  {task.status === "ASSIGNED" && (
                    <Button
                      size="sm"
                      onClick={() => handleStartWork(task.id)}
                      className="h-7 text-xs font-semibold"
                    >
                      Start Work
                    </Button>
                  )}
                  {task.status === "IN_PROGRESS" && (
                    <Button
                      size="sm"
                      onClick={() => setResolvingTask(task)}
                      className="h-7 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      Resolve
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedTask(task)}
                    className="h-7 text-xs"
                  >
                    Details
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {filteredTasks.length === 0 && (
            <div className="p-8 text-center">
              <EmptyState
                title="No Work Orders Found"
                description="No maintenance tasks match your active filter criteria."
              />
            </div>
          )}
        </div>
      </div>

      {/* TASK DETAIL MODAL */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-foreground">
                    {selectedTask.ticketNo}
                  </span>
                  <StatusChip status={selectedTask.status} />
                  <PriorityBadge priority={selectedTask.priority} />
                </div>
                <h3 className="mt-1 text-base font-bold text-foreground">
                  {selectedTask.category} Repair
                </h3>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="mt-4 space-y-5 text-xs">
              {/* Location & Reporter Info */}
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Campus Location
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {selectedTask.building}, {selectedTask.floor}
                  </p>
                  <p className="text-muted-foreground">{selectedTask.room}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Reporter
                  </span>
                  <p className="font-semibold text-foreground mt-0.5">
                    {selectedTask.reporterName}
                  </p>
                  <p className="text-muted-foreground">{selectedTask.reporterEmail}</p>
                </div>
              </div>

              {/* Description */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Issue Description
                </span>
                <p className="rounded-lg border border-border bg-muted/10 p-3 text-xs leading-relaxed text-foreground">
                  {selectedTask.description}
                </p>
              </div>

              {/* Uploaded Damage Photos */}
              {selectedTask.photos && selectedTask.photos.length > 0 && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Evidence Photos ({selectedTask.photos.length})
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {selectedTask.photos.map((photo) => (
                      <div key={photo.id} className="group relative overflow-hidden rounded-lg border border-border bg-muted/40 aspect-video">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={photo.caption || "Damage photo"}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute bottom-0 inset-x-0 bg-black/60 px-2 py-1 text-[10px] font-semibold text-white truncate">
                          {photo.kind}: {photo.caption || "Report Evidence"}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Audit Timeline */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                  Status History & Audit Trail
                </span>
                <div className="space-y-2 rounded-lg border border-border bg-muted/10 p-3">
                  {selectedTask.history.map((entry) => (
                    <div key={entry.id} className="flex items-start gap-2 text-xs border-b border-border/40 pb-2 last:border-0 last:pb-0">
                      <div className="mt-0.5 h-2 w-2 rounded-full bg-primary shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">
                            {entry.actorName} ({entry.actorRole})
                          </span>
                          <span className="text-[10px] text-muted-foreground">{entry.timestamp}</span>
                        </div>
                        <p className="text-muted-foreground mt-0.5">{entry.note}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Progress Note */}
              <div className="border-t border-border pt-4">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1.5">
                  Add Technician Progress Note
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. Procured replacement ceramic valve cartridge from Central Store..."
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    className="text-xs h-9"
                  />
                  <Button
                    size="sm"
                    onClick={handleAddProgressNote}
                    disabled={!progressNote.trim()}
                    className="h-9 gap-1.5 text-xs font-semibold shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Post</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
              <Button asChild variant="outline" size="sm" className="text-xs font-semibold">
                <Link href={`/reports/${selectedTask.id}`}>
                  <span>Full Ticket Page</span>
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>

              <div className="flex items-center gap-2">
                {selectedTask.status === "ASSIGNED" && (
                  <Button
                    size="sm"
                    onClick={() => handleStartWork(selectedTask.id)}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Start Work</span>
                  </Button>
                )}
                {selectedTask.status === "IN_PROGRESS" && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setResolvingTask(selectedTask)
                      setSelectedTask(null)
                    }}
                    className="gap-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Mark as Resolved</span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RESOLUTION PROOF MODAL */}
      {resolvingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Submit Resolution Proof</h3>
                  <span className="font-mono text-xs text-muted-foreground">{resolvingTask.ticketNo}</span>
                </div>
              </div>
              <button
                onClick={() => setResolvingTask(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmResolve} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Resolution Notes *
                </label>
                <Textarea
                  required
                  rows={3}
                  placeholder="Detail the work performed (e.g. Replaced worn faucet washer and Teflon tape, tested water flow with zero leaks)."
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  className="text-xs"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Parts / Materials Used (Optional)
                </label>
                <Input
                  placeholder="e.g. 1x 15mm Brass Cartridge, Teflon tape spool"
                  value={partsReplaced}
                  onChange={(e) => setPartsReplaced(e.target.value)}
                  className="text-xs h-9"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Proof of Repair Photo
                </label>
                <button
                  type="button"
                  onClick={() => setHasAfterPhoto(!hasAfterPhoto)}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 transition-colors",
                    hasAfterPhoto
                      ? "border-emerald-500 bg-emerald-50/40 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-300 font-semibold"
                      : "border-border bg-muted/20 text-muted-foreground hover:border-primary/50"
                  )}
                >
                  <Camera className="h-4 w-4" />
                  <span>{hasAfterPhoto ? "Proof photo attached: after_repair_verified.jpg" : "Click to simulate attaching after-repair photo"}</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setResolvingTask(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">
                  Confirm & Close Order
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
