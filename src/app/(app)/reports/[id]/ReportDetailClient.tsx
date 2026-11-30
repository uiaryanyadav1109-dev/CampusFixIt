"use client"

import * as React from "react"
import Link from "next/link"
import { 
  ArrowLeft, 
  MapPin, 
  Calendar, 
  Clock, 
  User, 
  Send,
  MessageSquare,
  RotateCcw
} from "lucide-react"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { PhotoGallery } from "@/components/PhotoGallery"
import { ImageComparisonSlider } from "@/components/ImageComparisonSlider"
import { Timeline } from "@/components/Timeline"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MOCK_REPORTS } from "@/lib/mock-data"

export function ReportDetailClient({ reportId }: { reportId: string }) {
  const [report, setReport] = React.useState<any>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [fetchError, setFetchError] = React.useState<string | null>(null)
  const [commentText, setCommentText] = React.useState("")
  const [comments, setComments] = React.useState<any[]>([])

  // Load genuine report details from database via API
  React.useEffect(() => {
    let isMounted = true
    async function loadReport() {
      setIsLoading(true)
      try {
        const res = await fetch(`/api/v1/reports/${reportId}`)
        if (res.ok) {
          const r = await res.json()
          if (isMounted) {
            setReport({
              id: r.id,
              ticketNo: r.ticketNo,
              category: r.category?.name || 'General',
              description: r.description,
              building: r.location?.building || 'Campus',
              floor: r.location?.floor || '',
              room: r.location?.room || '',
              priority: r.priority,
              status: r.status,
              createdAt: r.createdAt,
              dueAt: r.dueAt || '',
              reporterName: r.reporter?.name || 'Anonymous',
              reporterEmail: r.reporter?.email || '',
              assigneeName: r.assignee?.name || null,
              departmentName: r.department?.name || 'Estates & Facilities',
              photos: (r.media || []).map((m: any) => ({
                id: m.id,
                url: `/api/v1/uploads/file?key=${encodeURIComponent(m.key)}`,
                caption: m.kind,
              })),
              history: r.history || [],
            })
            setComments(r.comments || [])
          }
        } else if (res.status === 404) {
          if (isMounted) setFetchError('Report not found or not accessible.')
        } else {
          if (isMounted) setFetchError('Failed to load report details.')
        }
      } catch (err) {
        if (isMounted) setFetchError('Network error while loading report.')
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadReport()
    return () => { isMounted = false }
  }, [reportId])

  // Reopen State
  const [reopenNote, setReopenNote] = React.useState("")
  const [isReopening, setIsReopening] = React.useState(false)

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return
    setComments([
      ...comments,
      {
        id: `c-${Date.now()}`,
        author: "Aryan Yadav",
        role: "Reporter",
        text: commentText.trim(),
        time: "Just now",
      },
    ])
    setCommentText("")
  }

  const handleReopen = async () => {
    if (!reopenNote.trim()) return

    try {
      await fetch(`/api/v1/reports/${report.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "IN_PROGRESS",
          note: `Reopened by reporter: ${reopenNote.trim()}`,
        }),
      })
    } catch (err) {
      console.warn("Offline fallback for reopen:", err)
    }

    setReport({
      ...report,
      status: "IN_PROGRESS" as ReportStatusType,
      history: [
        ...report.history,
        {
          id: `h-${Date.now()}`,
          fromStatus: report.status,
          toStatus: "IN_PROGRESS" as ReportStatusType,
          actorName: "Aryan Yadav",
          actorRole: "Reporter",
          timestamp: "Just now",
          note: `Reopened by reporter: ${reopenNote.trim()}`,
        },
      ],
    })
    setIsReopening(false)
    setReopenNote("")
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground">
        Loading report details from database...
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

  const beforePhoto = report.photos.find((p: any) => p.kind === "BEFORE") ?? report.photos[0] ?? null
  const afterPhoto = report.photos.find((p: any) => p.kind === "AFTER") ?? null

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back Link */}
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground">
            <Link href="/my-reports">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Reports</span>
            </Link>
          </Button>
        </div>

        {/* Header Section */}
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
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
                Submitted {report.createdAt}
              </span>
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                Reporter: {report.reporterName}
              </span>
              {report.assigneeName && (
                <span className="flex items-center gap-1 text-primary font-medium">
                  Assigned Staff: {report.assigneeName}
                </span>
              )}
            </p>
          </div>

          {/* Action button if resolved */}
          {report.status === "RESOLVED" && !isReopening && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsReopening(true)}
              className="gap-1.5 text-xs text-amber-700 dark:text-amber-400 border-amber-300 hover:bg-amber-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reopen Issue</span>
            </Button>
          )}
        </div>

        {/* Reopen Dialog Box */}
        {isReopening && (
          <div className="my-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <h3 className="text-sm font-bold text-foreground">Reopen Report</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Explain why this issue requires further maintenance attention.
            </p>
            <Textarea
              placeholder="E.g. The leak has recurred after tap was used this afternoon."
              value={reopenNote}
              onChange={(e) => setReopenNote(e.target.value)}
              rows={2}
              className="mt-2 text-xs"
            />
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setIsReopening(false)} className="text-xs">
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!reopenNote.trim()}
                onClick={handleReopen}
                className="text-xs bg-amber-600 hover:bg-amber-700 text-white"
              >
                Submit Reopen Request
              </Button>
            </div>
          </div>
        )}

        {/* 2-Column Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main Column */}
          <div className="space-y-6 lg:col-span-2">
            {/* Description */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Issue Description</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-foreground">
                <p className="bg-muted/40 p-3.5 rounded-lg border border-border/50 text-xs">
                  {report.description}
                </p>
              </CardContent>
            </Card>

            {/* Before and After Image Comparison (Section 7) */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Repair Verification Evidence</CardTitle>
              </CardHeader>
              <CardContent>
                <ImageComparisonSlider
                  beforePhoto={beforePhoto}
                  afterPhoto={afterPhoto}
                  reportTicketNo={report.ticketNo}
                />
              </CardContent>
            </Card>

            {/* All Photos Gallery */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">Attached Damage Photographs</CardTitle>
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
                          {c.author} <span className="font-normal text-muted-foreground">({c.role})</span>
                        </span>
                        <time>{c.time}</time>
                      </div>
                      <p className="text-foreground leading-relaxed">{c.text}</p>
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
                    <Button type="submit" size="sm" className="gap-1.5 text-xs">
                      <Send className="h-3.5 w-3.5" />
                      <span>Post comment</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Column */}
          <div className="space-y-6">
            {/* Location Details */}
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
                  <p className="font-semibold text-foreground">{report.dueAt}</p>
                </div>
              </CardContent>
            </Card>

            {/* Status History Timeline */}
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
