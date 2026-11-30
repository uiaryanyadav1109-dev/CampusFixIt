"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Clock,
  User,
  Send,
  MessageSquare,
  RotateCcw,
  CheckCircle2,
  Wrench,
  AlertTriangle,
} from "lucide-react"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { PhotoGallery, type DamagePhoto } from "@/components/PhotoGallery"
import { ImageComparisonSlider } from "@/components/ImageComparisonSlider"
import { Timeline, type TimelineEntry } from "@/components/Timeline"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { Role } from "@/lib/permissions"

interface ReportDetailData {
  id: string
  ticketNo: string
  reporterId: string
  category: string
  description: string
  building: string
  floor: string
  room: string
  priority: PriorityType
  status: ReportStatusType
  createdAt: string
  resolvedAt: string | null
  closedAt: string | null
  dueAt: string | null
  reporterName: string
  assigneeName: string | null
  departmentName: string
  photos: Array<DamagePhoto & { kind: "BEFORE" | "AFTER" }>
  history: TimelineEntry[]
}

interface ReportCommentItem {
  id: string
  body: string
  createdAt: string
  user?: { name?: string; role?: string }
  author?: string
  role?: string
  time?: string
}

export function ReportDetailClient({ reportId }: { reportId: string }) {
  const { data: session } = useSession()
  const sessionUser = session?.user as { id?: string; name?: string | null; role?: Role } | undefined

  const [report, setReport] = React.useState<ReportDetailData | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [fetchError, setFetchError] = React.useState<string | null>(null)
  const [commentText, setCommentText] = React.useState("")
  const [postingComment, setPostingComment] = React.useState(false)
  const [comments, setComments] = React.useState<ReportCommentItem[]>([])
  const [actionError, setActionError] = React.useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null)

  const [reopenNote, setReopenNote] = React.useState("")
  const [isReopening, setIsReopening] = React.useState(false)
  const [updatingStatus, setUpdatingStatus] = React.useState(false)

  const loadReport = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/reports/${reportId}`)
      if (res.ok) {
        const r = await res.json()
        setReport({
          id: r.id,
          ticketNo: r.ticketNo,
          reporterId: r.reporterId || r.reporter?.id || "",
          category: r.category?.name || "General",
          description: r.description,
          building: r.location?.building || "Campus",
          floor: r.location?.floor || "",
          room: r.location?.room || "",
          priority: r.priority,
          status: r.status,
          createdAt: r.createdAt,
          resolvedAt: r.resolvedAt || null,
          closedAt: r.closedAt || null,
          dueAt: r.dueAt || null,
          reporterName: r.reporter?.name || "Reporter",
          assigneeName: r.assignee?.name || null,
          departmentName: r.department?.name || "Estates & Facilities",
          photos: (r.media || []).map((m: { id: string; key: string; kind: "BEFORE" | "AFTER" }) => ({
            id: m.id,
            url: `/api/v1/uploads/file?key=${encodeURIComponent(m.key)}`,
            caption: m.kind === "AFTER" ? "AFTER (Repair)" : "BEFORE (Damage)",
            kind: m.kind,
          })),
          history: (r.history || []).map((h: {
            id: string
            fromStatus: ReportStatusType | null
            toStatus: ReportStatusType
            note?: string | null
            createdAt: string
            changedBy?: { name?: string | null; role?: string | null } | null
          }) => ({
            id: h.id,
            fromStatus: h.fromStatus,
            toStatus: h.toStatus,
            note: h.note || undefined,
            timestamp: new Date(h.createdAt).toLocaleString(),
            actorName: h.changedBy?.name || "System",
            actorRole: h.changedBy?.role || "SYSTEM",
          })),
        })
        setComments(r.comments || [])
        setFetchError(null)
      } else if (res.status === 404) {
        setFetchError("Report not found or not accessible.")
      } else if (res.status === 403) {
        setFetchError("You do not have permission to view this report.")
      } else {
        setFetchError("Failed to load report details.")
      }
    } catch {
      setFetchError("Network error while loading report.")
    } finally {
      setIsLoading(false)
    }
  }, [reportId])

  React.useEffect(() => {
    void loadReport()
  }, [loadReport])

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim() || !report || postingComment) return
    setPostingComment(true)
    setActionError(null)
    try {
      const res = await fetch(`/api/v1/reports/${report.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentText.trim(), isInternal: false }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setActionError(err?.error?.message || "Unable to post comment.")
        return
      }
      setCommentText("")
      await loadReport()
    } catch {
      setActionError("Network error while posting comment.")
    } finally {
      setPostingComment(false)
    }
  }

  const handleConfirmResolution = async () => {
    if (!report || updatingStatus) return
    setUpdatingStatus(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const res = await fetch(`/api/v1/reports/${report.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "CLOSED",
          note: "Resolution confirmed by reporter.",
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setActionError(err?.error?.message || "Unable to confirm resolution.")
        return
      }
      setActionSuccess("Resolution confirmed. Ticket has been closed.")
      await loadReport()
    } catch {
      setActionError("Network error while confirming resolution.")
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handleReopen = async () => {
    if (!reopenNote.trim() || !report || updatingStatus) return
    setUpdatingStatus(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const res = await fetch(`/api/v1/reports/${report.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "IN_PROGRESS",
          note: `Reopened by reporter: ${reopenNote.trim()}`,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        setActionError(err?.error?.message || "Unable to reopen report.")
        return
      }
      setIsReopening(false)
      setReopenNote("")
      setActionSuccess("Report reopened and returned to In Progress.")
      await loadReport()
    } catch {
      setActionError("Network error while reopening report.")
    } finally {
      setUpdatingStatus(false)
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading report details...
      </div>
    )
  }

  if (fetchError || !report) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center space-y-4">
        <h2 className="text-lg font-bold text-destructive">Report Unavailable</h2>
        <p className="text-sm text-muted-foreground">{fetchError || "The requested report could not be found."}</p>
        <Button asChild variant="outline" size="sm">
          <Link href="/my-reports">Return to My Reports</Link>
        </Button>
      </div>
    )
  }

  const beforePhotos = report.photos.filter((p) => p.kind === "BEFORE")
  const afterPhotos = report.photos.filter((p) => p.kind === "AFTER")
  const resolvedEntry = [...report.history].reverse().find((h) => h.toStatus === "RESOLVED")

  const canVerifyResolution =
    report.status === "RESOLVED" &&
    Boolean(
      sessionUser &&
        (sessionUser.id === report.reporterId ||
          sessionUser.role === "ADMIN" ||
          sessionUser.role === "SUPER_ADMIN")
    )

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground">
          <Link href="/my-reports">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Reports</span>
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
              {report.ticketNo}
            </span>
            <StatusChip status={report.status} />
            <PriorityBadge priority={report.priority} />
          </div>
          <h1 className="mt-2 text-xl font-bold text-foreground sm:text-2xl">
            {report.category} Damage Report
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Submitted {new Date(report.createdAt).toLocaleString()}
            </span>
            <span className="flex items-center gap-1">
              <User className="h-3.5 w-3.5" />
              Reporter: {report.reporterName}
            </span>
            {report.assigneeName && (
              <span className="flex items-center gap-1 text-primary font-medium">
                <Wrench className="h-3.5 w-3.5" />
                Assigned Staff: {report.assigneeName}
              </span>
            )}
          </p>
        </div>

        {/* Reporter Resolution Verification Actions */}
        {canVerifyResolution && !isReopening && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={updatingStatus}
              onClick={handleConfirmResolution}
              className="min-h-[40px] gap-1.5 text-xs font-semibold"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Confirm resolution</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={updatingStatus}
              onClick={() => setIsReopening(true)}
              className="min-h-[40px] gap-1.5 text-xs text-amber-700 dark:text-amber-400 border-amber-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Problem still exists</span>
            </Button>
          </div>
        )}
      </div>

      {actionError && (
        <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Reopen Form */}
      {isReopening && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-foreground">Reopen Report</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              A reason is required to reopen this ticket and notify the assigned maintenance staff and administrators.
            </p>
          </div>
          <Textarea
            placeholder="Explain why the issue still exists (e.g., leak recurred after testing)..."
            value={reopenNote}
            onChange={(e) => setReopenNote(e.target.value)}
            rows={2}
            className="text-xs"
            aria-label="Reason for reopening report"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsReopening(false)} className="text-xs">
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!reopenNote.trim() || updatingStatus}
              onClick={handleReopen}
              className="text-xs bg-amber-600 hover:bg-amber-700 text-white"
            >
              {updatingStatus ? "Reopening..." : "Submit Reopen Request"}
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Description */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Issue Description</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-foreground">
              <p className="whitespace-pre-line bg-muted/40 p-3.5 rounded-lg border border-border/50 text-xs">
                {report.description}
              </p>
            </CardContent>
          </Card>

          {/* Dedicated Repair Evidence Section */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Repair Evidence</CardTitle>
              <CardDescription className="text-xs">
                Compare original BEFORE damage evidence with staff AFTER repair completion photos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <ImageComparisonSlider
                beforePhotos={beforePhotos}
                afterPhotos={afterPhotos}
                reportTicketNo={report.ticketNo}
              />

              {/* Repair Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-border bg-muted/20 p-3.5 text-xs">
                <div>
                  <span className="text-muted-foreground block">Completed By</span>
                  <span className="font-semibold text-foreground">
                    {report.assigneeName || "Unassigned"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Resolution Date</span>
                  <span className="font-semibold text-foreground">
                    {report.resolvedAt ? new Date(report.resolvedAt).toLocaleString() : "Pending resolution"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Verification Status</span>
                  <span className="font-semibold text-foreground">
                    {report.status === "CLOSED"
                      ? "Verified & Closed"
                      : report.status === "RESOLVED"
                      ? "Awaiting Confirmation"
                      : "In Maintenance Workflow"}
                  </span>
                </div>
                {resolvedEntry?.note && (
                  <div className="sm:col-span-3 border-t border-border pt-2.5 mt-1">
                    <span className="text-muted-foreground block mb-0.5">Repair Notes</span>
                    <p className="text-foreground">{resolvedEntry.note}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* All Attached Photos */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">All Attached Photographs ({report.photos.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <PhotoGallery photos={report.photos} reportTicketNo={report.ticketNo} />
            </CardContent>
          </Card>

          {/* Comments & Updates */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base font-semibold">
                <MessageSquare className="h-4 w-4" />
                <span>Discussion & Updates ({comments.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {comments.map((c) => (
                  <div key={c.id} className="rounded-lg border border-border bg-card p-3 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground mb-1">
                      <span className="font-semibold text-foreground">
                        {c.user?.name || c.author || "User"}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({c.user?.role || c.role || "Member"})
                        </span>
                      </span>
                      <time>{c.createdAt ? new Date(c.createdAt).toLocaleString() : c.time}</time>
                    </div>
                    <p className="text-foreground leading-relaxed">{c.body}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddComment} className="mt-4 space-y-2">
                <Textarea
                  placeholder="Add a public comment or status update..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  rows={2}
                  className="text-xs"
                  aria-label="Add comment text"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" disabled={postingComment || !commentText.trim()} className="gap-1.5 text-xs">
                    <Send className="h-3.5 w-3.5" />
                    <span>{postingComment ? "Posting..." : "Post comment"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <MapPin className="h-4 w-4 text-primary" />
                <span>Location Details</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div>
                <span className="text-muted-foreground">Building:</span>
                <p className="font-semibold text-foreground">{report.building}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Floor:</span>
                <p className="font-semibold text-foreground">{report.floor}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Room / Area:</span>
                <p className="font-semibold text-foreground">{report.room}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Department:</span>
                <p className="font-semibold text-foreground">{report.departmentName}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Target SLA:</span>
                <p className="font-semibold text-foreground">
                  {report.dueAt ? new Date(report.dueAt).toLocaleString() : "Assigned upon dispatch"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Clock className="h-4 w-4 text-primary" />
                <span>Activity History</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline entries={report.history} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
