"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import {
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  Bell,
  MessageSquareShare,
  ArrowRight,
  AlertCircle,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { EmptyState } from "@/components/EmptyState"
import { DashboardSkeleton } from "@/components/LoadingSkeleton"
import { ErrorState } from "@/components/ErrorState"

interface ReportSummary {
  id: string
  ticketNo: string
  status: ReportStatusType
  priority: string
  description: string
  createdAt: string
  category?: { name: string }
  location?: { building: string; room: string }
}

interface NotificationItem {
  id: string
  title: string
  message: string
  href: string
  createdAt: string
}

interface CommunityPreview {
  id: string
  title: string
  category: string
  building: string
  createdAt: string
}

export default function DashboardPage() {
  const { data: session } = useSession()
  const [reports, setReports] = React.useState<ReportSummary[]>([])
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([])
  const [communityPosts, setCommunityPosts] = React.useState<CommunityPreview[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    async function load() {
      try {
        const [repRes, notifRes, commRes] = await Promise.all([
          fetch("/api/v1/reports/mine?pageSize=25"),
          fetch("/api/v1/notifications?pageSize=5"),
          fetch("/api/v1/community/posts?pageSize=4"),
        ])

        if (!repRes.ok && repRes.status === 401) {
          if (active) setError("Please sign in to view your dashboard.")
          return
        }

        const repData = repRes.ok ? await repRes.json() : { items: [] }
        const notifData = notifRes.ok ? await notifRes.json() : { items: [] }
        const commData = commRes.ok ? await commRes.json() : { items: [] }

        if (active) {
          setReports(repData.items || [])
          setNotifications(notifData.items || [])
          setCommunityPosts(commData.items || [])
        }
      } catch {
        if (active) setError("Unable to load dashboard data. Please try again.")
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const pendingCount = reports.filter((r) => r.status === "SUBMITTED" || r.status === "VERIFIED").length
  const activeCount = reports.filter((r) => r.status === "ASSIGNED" || r.status === "IN_PROGRESS").length
  const resolvedCount = reports.filter((r) => r.status === "RESOLVED" || r.status === "CLOSED").length

  const firstName = session?.user?.name?.split(" ")[0] || "there"

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description="Track your submitted campus damage reports, recent status updates, and campus feed activity."
      >
        <Button asChild className="gap-2">
          <Link href="/report/new">
            <PlusCircle className="h-4 w-4" />
            <span>Report an Issue</span>
          </Link>
        </Button>
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      ) : loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium">Total Submitted</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : reports.length}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-primary" />
                <span>All your reports</span>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium">Pending Review</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : pendingCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span>Submitted or verified</span>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium">Active Repairs</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : activeCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-blue-600" />
                <span>Assigned or in progress</span>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardDescription className="text-xs font-medium">Resolved & Closed</CardDescription>
                <CardTitle className="text-2xl font-bold">{loading ? "—" : resolvedCount}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Completed repairs</span>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Recent Reports */}
            <Card className="lg:col-span-2 border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base font-bold">Recent Reports</CardTitle>
                  <CardDescription className="text-xs">Your latest campus damage submissions</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm" className="text-xs gap-1">
                  <Link href="/my-reports">
                    <span>View all</span>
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
                ) : reports.length === 0 ? (
                  <EmptyState
                    icon={FileText}
                    title="No reports yet"
                    description="Spotted broken property on campus? Submit your first report in under a minute."
                    actionLabel="Report Damage"
                    actionHref="/report/new"
                  />
                ) : (
                  <div className="space-y-3">
                    {reports.slice(0, 5).map((report) => (
                      <Link
                        key={report.id}
                        href={`/reports/${report.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5 hover:bg-muted/50 transition-colors"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-primary">{report.ticketNo}</span>
                            <span className="text-xs font-semibold text-foreground truncate">
                              {report.category?.name || "Report"}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {report.location ? `${report.location.building} · ${report.location.room} — ` : ""}
                            {report.description}
                          </p>
                        </div>
                        <StatusChip status={report.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Notifications & Community Preview */}
            <div className="space-y-6">
              <Card className="border-border bg-card">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <Bell className="h-4 w-4 text-primary" />
                    <span>Recent Activity</span>
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm" className="text-xs">
                    <Link href="/notifications">View all</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="space-y-2">
                      <div className="h-12 rounded-lg bg-muted animate-pulse" />
                      <div className="h-12 rounded-lg bg-muted animate-pulse" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                      No recent ticket updates yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {notifications.slice(0, 4).map((n) => (
                        <Link
                          key={n.id}
                          href={n.href}
                          className="block rounded-lg border border-border/70 p-2.5 hover:bg-muted/50 transition-colors"
                        >
                          <p className="text-xs font-semibold text-foreground truncate">{n.title}</p>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{n.message}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-border bg-card">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <MessageSquareShare className="h-4 w-4 text-primary" />
                    <span>Campus Feed</span>
                  </CardTitle>
                  <Button asChild variant="ghost" size="sm" className="text-xs">
                    <Link href="/community">Open Feed</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="space-y-2">
                      <div className="h-12 rounded-lg bg-muted animate-pulse" />
                    </div>
                  ) : communityPosts.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-4 text-center">
                      No community posts yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {communityPosts.slice(0, 3).map((post) => (
                        <Link
                          key={post.id}
                          href={`/community/${post.id}`}
                          className="block rounded-lg border border-border/70 p-2.5 hover:bg-muted/50 transition-colors"
                        >
                          <p className="text-xs font-semibold text-foreground truncate">{post.title}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {post.category} · {post.building}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
