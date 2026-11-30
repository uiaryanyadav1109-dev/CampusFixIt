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
  ArrowRight,
  Camera,
  Play,
  Check,
  X,
  AlertTriangle,
} from "lucide-react"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"
import { PageHeader } from "@/components/PageHeader"

interface StaffTask {
  id: string
  ticketNo: string
  priority: string
  status: ReportStatusType
  description: string
  createdAt: string
  dueAt: string | null
  isOverdue: boolean
  category: { id: string; name: string }
  location: { building: string; floor: string; room: string }
  department: { name: string } | null
  reporter: { name: string; email: string }
  media: Array<{ id: string; key: string; kind: string; url: string }>
}

export default function StaffTasksPage() {
  const [tasks, setTasks] = React.useState<StaffTask[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [refreshing, setRefreshing] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL")
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

  // Resolution modal state
  const [resolvingTask, setResolvingTask] = React.useState<StaffTask | null>(null)
  const [resolutionNote, setResolutionNote] = React.useState("")
  const [partsReplaced, setPartsReplaced] = React.useState("")
  const [submittingResolution, setSubmittingResolution] = React.useState(false)
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false)
  const [afterPhotoKey, setAfterPhotoKey] = React.useState<string | null>(null)
  const [afterPhotoPreview, setAfterPhotoPreview] = React.useState<string | null>(null)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  const fetchTasks = React.useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch("/api/v1/staff/tasks?pageSize=100")
      if (!res.ok) {
        if (res.status === 401) {
          setError("Session expired. Please sign in.")
          return
        }
        if (res.status === 403) {
          setError("Access restricted. Only maintenance staff may view this dashboard.")
          return
        }
        throw new Error(`Failed to load work orders (Status ${res.status})`)
      }
      const data = await res.json()
      setTasks(data.items || [])
    } catch (err: any) {
      console.error("Staff tasks fetch error:", err)
      setError(err.message || "Failed to load assigned work orders.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  // Real database metrics computed from loaded work orders
  const metrics = React.useMemo(() => {
    const total = tasks.length
    const assigned = tasks.filter((t) => t.status === "ASSIGNED").length
    const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length
    const overdue = tasks.filter((t) => t.isOverdue).length
    return { total, assigned, inProgress, overdue }
  }, [tasks])

  // Start Work transition
  const handleStartWork = async (taskId: string) => {
    try {
      const res = await fetch(`/api/v1/reports/${taskId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "IN_PROGRESS",
          note: "Work started by maintenance technician.",
        }),
      })

      if (!res.ok) {
        const errJson = await res.json()
        throw new Error(errJson.error?.message || "Failed to update status")
      }

      showToast("Work started. Status updated to IN PROGRESS.")
      fetchTasks()
    } catch (err: any) {
      showToast(err.message || "Error starting work.")
    }
  }

  // Handle AFTER photo selection & upload to signed URL
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploadingPhoto(true)
      // 1. Get signed upload URL
      const signRes = await fetch("/api/v1/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        }),
      })

      if (!signRes.ok) throw new Error("Failed to sign upload request")
      const signData = await signRes.json()

      // 2. Upload file directly
      const putRes = await fetch(signData.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      })

      if (!putRes.ok) throw new Error("Failed to upload image")

      setAfterPhotoKey(signData.key)
      setAfterPhotoPreview(URL.createObjectURL(file))
      showToast("Completion photo uploaded successfully.")
    } catch (err: any) {
      showToast(err.message || "Failed to upload photo.")
    } finally {
      setUploadingPhoto(false)
    }
  }

  // Confirm Resolution
  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolvingTask) return
    if (!resolutionNote.trim()) {
      showToast("Please provide details of the completed repair.")
      return
    }

    try {
      setSubmittingResolution(true)
      const fullNote = partsReplaced.trim()
        ? `${resolutionNote.trim()} (Parts Replaced: ${partsReplaced.trim()})`
        : resolutionNote.trim()

      // Attach AFTER photo before transitioning to RESOLVED (workflow requires AFTER photo)
      if (afterPhotoKey) {
        const mediaRes = await fetch(`/api/v1/reports/${resolvingTask.id}/media`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            key: afterPhotoKey,
            kind: "AFTER",
          }),
        })
        if (!mediaRes.ok) {
          const mediaErr = await mediaRes.json().catch(() => ({}))
          throw new Error(mediaErr?.error?.message || "Failed to attach AFTER photograph.")
        }
      }

      const res = await fetch(`/api/v1/reports/${resolvingTask.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "RESOLVED",
          note: fullNote,
        }),
      })

      if (!res.ok) {
        const errJson = await res.json()
        throw new Error(errJson.error?.message || "Failed to resolve work order")
      }

      showToast("Work order marked as RESOLVED.")
      setResolvingTask(null)
      setResolutionNote("")
      setPartsReplaced("")
      setAfterPhotoKey(null)
      setAfterPhotoPreview(null)
      fetchTasks()
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Error resolving task.")
    } finally {
      setSubmittingResolution(false)
    }
  }

  const filteredTasks = React.useMemo(() => {
    return tasks.filter((t) => {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        t.ticketNo.toLowerCase().includes(q) ||
        t.category.name.toLowerCase().includes(q) ||
        t.location.building.toLowerCase().includes(q) ||
        t.location.room.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)

      if (!matchesSearch) return false

      if (statusFilter === "ALL") return true
      if (statusFilter === "OVERDUE") return t.isOverdue
      return t.status === statusFilter
    })
  }, [tasks, searchQuery, statusFilter])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="Assigned Work Orders"
        description="View and execute maintenance tasks assigned to your technician queue."
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRefreshing(true)
            fetchTasks()
          }}
          disabled={loading || refreshing}
          className="h-9 gap-1.5 text-xs font-medium"
        >
          <RotateCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Queue</span>
        </Button>
      </PageHeader>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Assigned Tasks</p>
            <Wrench className="h-4 w-4 text-muted-foreground/60" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.total}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Active in your queue</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">Ready to Start</p>
            <Clock className="h-4 w-4 text-blue-600/70 dark:text-blue-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.assigned}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Awaiting inspection</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400">In Progress</p>
            <AlertCircle className="h-4 w-4 text-amber-600/70 dark:text-amber-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.inProgress}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Actively being repaired</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-destructive">Overdue SLA</p>
            <AlertTriangle className="h-4 w-4 text-destructive/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-destructive">{loading ? "—" : metrics.overdue}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Exceeded SLA target</p>
        </Card>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search by ticket no, category, building, room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9 text-xs"
            aria-label="Search work orders"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {[
            { id: "ALL", label: "All Work Orders" },
            { id: "ASSIGNED", label: "Assigned" },
            { id: "IN_PROGRESS", label: "In Progress" },
            { id: "OVERDUE", label: "Overdue" },
          ].map((tab) => {
            const isSelected = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors select-none ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="rounded-md bg-foreground text-background px-4 py-2.5 text-xs font-medium shadow-md transition-opacity">
          {toastMessage}
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchTasks} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !error && (
        <div className="space-y-3">
          <div className="h-12 w-full bg-muted/40 animate-pulse rounded-md" />
          <div className="h-16 w-full bg-muted/30 animate-pulse rounded-md" />
          <div className="h-16 w-full bg-muted/30 animate-pulse rounded-md" />
        </div>
      )}

      {/* Content */}
      {!loading && !error && filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={searchQuery || statusFilter !== "ALL" ? "No matching work orders" : "No pending work orders"}
          description={
            searchQuery || statusFilter !== "ALL"
              ? "No assigned tasks match your search or filter."
              : "Great job! There are currently no active work orders assigned to you."
          }
          actionLabel={searchQuery || statusFilter !== "ALL" ? "Clear filters" : undefined}
          onAction={
            searchQuery || statusFilter !== "ALL"
              ? () => {
                  setSearchQuery("")
                  setStatusFilter("ALL")
                }
              : undefined
          }
        />
      ) : !loading && !error ? (
        <>
          {/* Mobile Task Cards (<640px) */}
          <div className="grid grid-cols-1 gap-3 sm:hidden">
            {filteredTasks.map((task) => (
              <Card key={task.id} className="p-4 border-border/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">{task.ticketNo}</span>
                  <div className="flex items-center gap-1.5">
                    {task.isOverdue && (
                      <span className="rounded bg-destructive/10 text-destructive text-[10px] font-bold px-1.5 py-0.5">
                        OVERDUE
                      </span>
                    )}
                    <StatusChip status={task.status} size="sm" />
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-foreground">{task.category.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{task.description}</p>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/40">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {task.location.building} • {task.location.room}
                  </span>
                  <PriorityBadge priority={task.priority as any} size="sm" />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  {task.status === "ASSIGNED" && (
                    <Button
                      size="sm"
                      onClick={() => handleStartWork(task.id)}
                      className="flex-1 h-8 text-xs font-medium gap-1"
                    >
                      <Play className="h-3 w-3" />
                      <span>Start Work</span>
                    </Button>
                  )}
                  {task.status === "IN_PROGRESS" && (
                    <Button
                      size="sm"
                      onClick={() => setResolvingTask(task)}
                      className="flex-1 h-8 text-xs font-medium gap-1 bg-emerald-700 hover:bg-emerald-800 text-white"
                    >
                      <Check className="h-3 w-3" />
                      <span>Mark Resolved</span>
                    </Button>
                  )}
                  <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                    <Link href={`/reports/${task.id}`}>
                      <span>Details</span>
                    </Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table (>=640px) */}
          <div className="hidden sm:block overflow-hidden rounded-lg border border-border bg-card shadow-xs">
            <table className="w-full text-left text-sm" aria-label="Assigned work orders">
              <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">Ticket ID</th>
                  <th scope="col" className="px-4 py-3">Category & Details</th>
                  <th scope="col" className="px-4 py-3">Location</th>
                  <th scope="col" className="px-3 py-3">Priority</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">SLA Target</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-semibold text-foreground">
                        {task.ticketNo}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-foreground text-xs sm:text-sm">
                        {task.category.name}
                      </span>
                      <p className="text-[11px] text-muted-foreground truncate max-w-[220px]">
                        {task.description}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{task.location.building}</span>
                      <p className="text-[11px] text-muted-foreground">Floor {task.location.floor} • Room {task.location.room}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <PriorityBadge priority={task.priority as any} size="sm" />
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <StatusChip status={task.status} size="sm" />
                        {task.isOverdue && (
                          <span className="rounded bg-destructive/10 text-destructive text-[10px] font-bold px-1.5 py-0.5" title="Overdue">
                            OVERDUE
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                      {task.dueAt ? (
                        <span className={task.isOverdue ? "text-destructive font-medium" : ""}>
                          {new Date(task.dueAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/60">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {task.status === "ASSIGNED" && (
                          <Button
                            size="sm"
                            onClick={() => handleStartWork(task.id)}
                            className="h-8 text-xs font-medium gap-1 px-2.5"
                          >
                            <Play className="h-3 w-3" />
                            <span>Start</span>
                          </Button>
                        )}
                        {task.status === "IN_PROGRESS" && (
                          <Button
                            size="sm"
                            onClick={() => setResolvingTask(task)}
                            className="h-8 text-xs font-medium gap-1 px-2.5 bg-emerald-700 hover:bg-emerald-800 text-white"
                          >
                            <Check className="h-3 w-3" />
                            <span>Resolve</span>
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" asChild className="h-8 text-xs px-2.5">
                          <Link href={`/reports/${task.id}`}>
                            <span>View</span>
                            <ArrowRight className="h-3 w-3 ml-1" />
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {/* Resolution Dialog */}
      {resolvingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">Mark Work Order Resolved</h2>
                <p className="text-xs text-muted-foreground">Ticket {resolvingTask.ticketNo} • {resolvingTask.category.name}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setResolvingTask(null)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleConfirmResolve} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-foreground mb-1">
                  Repair Summary / Resolution Notes <span className="text-destructive">*</span>
                </label>
                <Textarea
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Describe the corrective action taken to repair the issue..."
                  className="h-20 text-xs"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-foreground mb-1">
                  Parts / Materials Replaced (Optional)
                </label>
                <Input
                  value={partsReplaced}
                  onChange={(e) => setPartsReplaced(e.target.value)}
                  placeholder="e.g. 1x Ball valve, 2m PVC pipe, seal tape"
                  className="h-8 text-xs"
                />
              </div>

              <div>
                <label className="block font-medium text-foreground mb-1">
                  Upload AFTER Completion Photo (Optional)
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors">
                    <Camera className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{uploadingPhoto ? "Uploading..." : "Choose Image"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoSelect}
                      disabled={uploadingPhoto}
                      className="sr-only"
                    />
                  </label>
                  {afterPhotoKey && (
                    <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                      <Check className="h-3 w-3" /> Photo attached
                    </span>
                  )}
                </div>
                {afterPhotoPreview && (
                  <div className="mt-2 relative h-20 w-32 rounded border border-border overflow-hidden">
                    <img
                      src={afterPhotoPreview}
                      alt="Repair completion preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/80">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResolvingTask(null)}
                  disabled={submittingResolution}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={submittingResolution || uploadingPhoto}
                  className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white font-medium"
                >
                  {submittingResolution ? "Submitting..." : "Confirm & Resolve"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
