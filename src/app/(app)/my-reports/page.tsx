"use client"

import * as React from "react"
import Link from "next/link"
import {
  Search,
  Plus,
  FileText,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Copy,
  Check,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"

interface ReportItem {
  id: string
  ticketNo: string
  category: string
  description: string
  building: string
  floor: string
  room: string
  priority: string
  status: ReportStatusType
  createdAt: string
  dueAt: string | null
  assigneeName: string | null
  departmentName: string
  thumbnailUrl: string | null
}

export default function MyReportsPage() {
  const [reports, setReports] = React.useState<ReportItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL")
  const [copiedId, setCopiedId] = React.useState<string | null>(null)
  const [refreshing, setRefreshing] = React.useState(false)

  const fetchReports = React.useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch("/api/v1/reports/mine?pageSize=100")
      if (!res.ok) {
        if (res.status === 401) {
          setError("Please sign in to view your reports.")
          return
        }
        const errJson = await res.json().catch(() => null)
        setError(errJson?.error?.message || `Failed to load reports (Status ${res.status})`)
        return
      }
      const data = await res.json()
      setReports(data.items || [])
    } catch (err: any) {
      console.error("Error fetching student reports:", err)
      setError(err.message || "Failed to load reports from server.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const handleCopyTicket = (ticketNo: string) => {
    navigator.clipboard.writeText(ticketNo)
    setCopiedId(ticketNo)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // Real database metrics computed from fetched reports
  const metrics = React.useMemo(() => {
    const total = reports.length
    const pending = reports.filter((r) => ["SUBMITTED", "VERIFIED"].includes(r.status)).length
    const inProgress = reports.filter((r) => ["ASSIGNED", "IN_PROGRESS"].includes(r.status)).length
    const resolved = reports.filter((r) => ["RESOLVED", "CLOSED"].includes(r.status)).length
    return { total, pending, inProgress, resolved }
  }, [reports])

  // Client-side search and status filtering
  const filteredReports = React.useMemo(() => {
    return reports.filter((rep) => {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        rep.ticketNo.toLowerCase().includes(q) ||
        rep.description.toLowerCase().includes(q) ||
        rep.category.toLowerCase().includes(q) ||
        rep.building.toLowerCase().includes(q) ||
        rep.room.toLowerCase().includes(q)

      if (!matchesSearch) return false

      if (statusFilter === "ALL") return true
      if (statusFilter === "ACTIVE") {
        return ["SUBMITTED", "VERIFIED", "ASSIGNED", "IN_PROGRESS"].includes(rep.status)
      }
      return rep.status === statusFilter
    })
  }, [reports, searchQuery, statusFilter])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="My Submitted Reports"
        description="Track status updates, technician assignments, and resolution timelines for your campus damage reports."
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true)
              fetchReports()
            }}
            disabled={loading || refreshing}
            className="h-9 gap-1.5 text-xs font-medium"
            title="Refresh reports"
          >
            <RotateCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button asChild size="sm" className="h-9 gap-1.5 font-semibold shadow-xs">
            <Link href="/report/new">
              <Plus className="h-4 w-4" />
              <span>New Report</span>
            </Link>
          </Button>
        </div>
      </PageHeader>

      {/* Metrics Row - Real Data */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Total Reports</p>
            <FileText className="h-4 w-4 text-muted-foreground/60" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.total}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">All reports on your account</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400">Under Review</p>
            <Clock className="h-4 w-4 text-amber-600/70 dark:text-amber-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.pending}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Submitted or verified</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">In Progress</p>
            <AlertCircle className="h-4 w-4 text-blue-600/70 dark:text-blue-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.inProgress}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Assigned to maintenance</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Resolved</p>
            <CheckCircle2 className="h-4 w-4 text-emerald-600/70 dark:text-emerald-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.resolved}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Repaired or closed</p>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search by ticket no, category, building, room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9 text-xs"
            aria-label="Search my reports"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by report status">
          {[
            { id: "ALL", label: "All Tickets" },
            { id: "ACTIVE", label: "Active" },
            { id: "IN_PROGRESS", label: "In Progress" },
            { id: "RESOLVED", label: "Resolved" },
            { id: "CLOSED", label: "Closed" },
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

      {/* Error state */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchReports} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      )}

      {/* Loading state skeleton */}
      {loading && !error && (
        <div className="space-y-3">
          <div className="h-10 w-full bg-muted/40 animate-pulse rounded-md" />
          <div className="h-16 w-full bg-muted/30 animate-pulse rounded-md" />
          <div className="h-16 w-full bg-muted/30 animate-pulse rounded-md" />
          <div className="h-16 w-full bg-muted/30 animate-pulse rounded-md" />
        </div>
      )}

      {/* Content Area */}
      {!loading && !error && filteredReports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={searchQuery || statusFilter !== "ALL" ? "No matching reports" : "No reports submitted yet"}
          description={
            searchQuery || statusFilter !== "ALL"
              ? "No reports match your active search terms or status filter."
              : "When you notice campus damages like broken furniture, water leaks, or power outages, submit a report here to notify maintenance."
          }
          actionLabel={searchQuery || statusFilter !== "ALL" ? "Clear all filters" : "Submit a damage report"}
          onAction={
            searchQuery || statusFilter !== "ALL"
              ? () => {
                  setSearchQuery("")
                  setStatusFilter("ALL")
                }
              : undefined
          }
          actionHref={searchQuery || statusFilter !== "ALL" ? undefined : "/report/new"}
        />
      ) : !loading && !error ? (
        <>
          {/* Mobile Cards (Screens < 640px) */}
          <div className="grid grid-cols-1 gap-3 sm:hidden">
            {filteredReports.map((report) => (
              <Card key={report.id} className="p-4 border-border/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">{report.ticketNo}</span>
                  <StatusChip status={report.status} size="sm" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{report.category}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{report.description}</p>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/40">
                  <span>
                    {report.building} • {report.room}
                  </span>
                  <PriorityBadge priority={report.priority as any} size="sm" />
                </div>
                <div className="pt-2">
                  <Button asChild variant="outline" size="sm" className="w-full text-xs font-medium justify-between">
                    <Link href={`/reports/${report.id}`}>
                      <span>View Report Progress</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          {/* Desktop Table (Screens >= 640px) */}
          <div className="hidden sm:block overflow-hidden rounded-lg border border-border bg-card shadow-xs">
            <table className="w-full text-left text-sm" aria-label="My submitted damage reports">
              <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">Ticket ID</th>
                  <th scope="col" className="px-4 py-3">Issue Category</th>
                  <th scope="col" className="px-4 py-3">Location</th>
                  <th scope="col" className="px-3 py-3">Priority</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Technician</th>
                  <th scope="col" className="px-4 py-3">Submitted</th>
                  <th scope="col" className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredReports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {rep.ticketNo}
                        </span>
                        <button
                          onClick={() => handleCopyTicket(rep.ticketNo)}
                          className="text-muted-foreground/50 hover:text-foreground transition-colors p-0.5 rounded"
                          title="Copy Ticket ID"
                          aria-label={`Copy ticket ID ${rep.ticketNo}`}
                        >
                          {copiedId === rep.ticketNo ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-foreground text-xs sm:text-sm">
                        {rep.category}
                      </span>
                      <p className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                        {rep.description}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{rep.building}</span>
                      <p className="text-[11px] text-muted-foreground">Floor {rep.floor} • Room {rep.room}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <PriorityBadge priority={rep.priority as any} size="sm" />
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusChip status={rep.status} size="sm" />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {rep.assigneeName ? (
                        <span className="font-medium text-foreground">{rep.assigneeName}</span>
                      ) : (
                        <span className="italic text-muted-foreground/70">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(rep.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="ghost" size="sm" asChild className="h-8 gap-1 text-xs font-semibold group-hover:bg-muted/60">
                        <Link href={`/reports/${rep.id}`}>
                          <span>Track</span>
                          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  )
}
