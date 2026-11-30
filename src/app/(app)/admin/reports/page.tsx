"use client"

import * as React from "react"
import Link from "next/link"
import { 
  Search, 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  ArrowLeft
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { EmptyState } from "@/components/EmptyState"
import { ErrorState } from "@/components/ErrorState"
import type { MockReportDetail } from "@/lib/mock-data"

interface ApiReportRecord {
  id: string
  ticketNo: string
  description: string
  priority: PriorityType
  status: ReportStatusType
  createdAt: string
  dueAt?: string | null
  category?: { name?: string } | null
  location?: { building?: string; floor?: string; room?: string } | null
  reporter?: { name?: string; email?: string } | null
  assignee?: { name?: string } | null
  department?: { name?: string } | null
  media?: Array<{ id: string; key: string; kind: string }>
  history?: MockReportDetail["history"]
}

export default function AdminReportsPage() {
  const [reports, setReports] = React.useState<MockReportDetail[]>([])
  const [departments, setDepartments] = React.useState<string[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [actionError, setActionError] = React.useState<string | null>(null)
  const [verifyingId, setVerifyingId] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState("ALL")
  const [priorityFilter, setPriorityFilter] = React.useState("ALL")
  const [departmentFilter, setDepartmentFilter] = React.useState("ALL")
  const [sortBy, setSortBy] = React.useState<"createdAt" | "dueAt" | "priority">("createdAt")
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("desc")
  
  // Pagination State
  const [currentPage, setCurrentPage] = React.useState(1)
  const pageSize = 5

  // Fetch real reports and departments from PostgreSQL via REST API
  const loadReports = React.useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      const [repRes, deptRes] = await Promise.all([
        fetch("/api/v1/reports?pageSize=100"),
        fetch("/api/v1/departments"),
      ])
      if (!repRes.ok) {
        throw new Error("Failed to load administrative reports directory.")
      }
      const data = (await repRes.json()) as { items?: ApiReportRecord[] }
      if (Array.isArray(data.items)) {
        const mapped: MockReportDetail[] = data.items.map((r) => ({
          id: r.id,
          ticketNo: r.ticketNo,
          category: r.category?.name || "General",
          description: r.description,
          building: r.location?.building || "Campus",
          floor: r.location?.floor || "",
          room: r.location?.room || "",
          priority: r.priority,
          status: r.status,
          createdAt: r.createdAt,
          dueAt: r.dueAt || "",
          reporterName: r.reporter?.name || "Anonymous",
          reporterEmail: r.reporter?.email || "",
          assigneeName: r.assignee?.name || null,
          departmentName: r.department?.name || "Estates & Facilities",
          photos: (r.media || []).map((m) => ({
            id: m.id,
            url: `/api/v1/uploads/file?key=${encodeURIComponent(m.key)}`,
            kind: (m.kind === "AFTER" ? "AFTER" : "BEFORE") as "BEFORE" | "AFTER",
            caption: m.kind,
          })),
          history: r.history || [],
        }))
        setReports(mapped)
      }
      if (deptRes.ok) {
        const deptData = (await deptRes.json()) as { items?: Array<{ name: string }> }
        if (Array.isArray(deptData.items)) {
          setDepartments(deptData.items.map((d) => d.name).sort())
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load reports from database.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadReports()
  }, [loadReports])

  const filteredAndSorted = React.useMemo(() => {
    const list = reports.filter((rep) => {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        rep.ticketNo.toLowerCase().includes(q) ||
        rep.category.toLowerCase().includes(q) ||
        rep.building.toLowerCase().includes(q) ||
        rep.room.toLowerCase().includes(q) ||
        rep.reporterName.toLowerCase().includes(q) ||
        rep.description.toLowerCase().includes(q)

      if (!matchesSearch) return false
      if (statusFilter !== "ALL" && rep.status !== statusFilter) return false
      if (priorityFilter !== "ALL" && rep.priority !== priorityFilter) return false
      if (departmentFilter !== "ALL" && rep.departmentName !== departmentFilter) return false

      return true
    })

    list.sort((a, b) => {
      if (sortBy === "createdAt") {
        const tA = new Date(a.createdAt).getTime()
        const tB = new Date(b.createdAt).getTime()
        return sortOrder === "asc" ? tA - tB : tB - tA
      }
      if (sortBy === "priority") {
        const pOrder: Record<PriorityType, number> = { CRITICAL: 4, HIGH: 3, NORMAL: 2, LOW: 1 }
        return sortOrder === "asc"
          ? pOrder[a.priority] - pOrder[b.priority]
          : pOrder[b.priority] - pOrder[a.priority]
      }
      return 0
    })

    return list
  }, [reports, searchQuery, statusFilter, priorityFilter, departmentFilter, sortBy, sortOrder])

  // Pagination slice
  const totalCount = filteredAndSorted.length
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const paginatedReports = filteredAndSorted.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handleClearFilters = () => {
    setSearchQuery("")
    setStatusFilter("ALL")
    setPriorityFilter("ALL")
    setDepartmentFilter("ALL")
    setCurrentPage(1)
  }

  const handleVerify = async (id: string) => {
    setVerifyingId(id)
    setActionError(null)
    try {
      const res = await fetch(`/api/v1/reports/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "VERIFIED",
          note: "Report verified by department administrator.",
        }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(body?.error?.message || "Unable to verify report.")
      }
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: "VERIFIED" as ReportStatusType } : r))
      )
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Unable to verify report.")
    } finally {
      setVerifyingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground">
            <Link href="/admin">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Admin Overview</span>
            </Link>
          </Button>
        </div>

        <PageHeader
          title="Campus Reports Directory"
          description="Filter, sort, inspect, and verify all campus property damage submissions."
        />

        {/* Filter Controls Bar */}
        <div className="my-6 space-y-3 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                placeholder="Search ticket, category, room, or reporter..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                className="pl-9 text-xs"
              />
            </div>

            {/* Clear Filters */}
            {(searchQuery || statusFilter !== "ALL" || priorityFilter !== "ALL" || departmentFilter !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="gap-1.5 text-xs text-muted-foreground hover:text-foreground h-9"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </Button>
            )}
          </div>

          {/* Dropdown Filters */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase">Status</label>
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="mt-1 text-xs"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="VERIFIED">Verified</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
                <option value="REJECTED">Rejected</option>
              </Select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase">Priority</label>
              <Select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="mt-1 text-xs"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="NORMAL">Normal</option>
                <option value="LOW">Low</option>
              </Select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase">Department</label>
              <Select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filter by department"
                className="mt-1 text-xs"
              >
                <option value="ALL">All Departments</option>
                {(departments.length > 0
                  ? departments
                  : Array.from(new Set(reports.map((r) => r.departmentName))).sort()
                ).map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase">Sort Order</label>
              <div className="flex gap-1 mt-1">
                <Select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="text-xs flex-1"
                >
                  <option value="createdAt">Date Reported</option>
                  <option value="priority">Priority</option>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                  aria-label="Toggle sort direction"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {actionError && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-rose-700">
            {actionError}
          </div>
        )}

        {/* Reports Table */}
        {loadError ? (
          <ErrorState message={loadError} onRetry={() => void loadReports()} />
        ) : isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground bg-card rounded-xl border border-border">
            Loading reports directory...
          </div>
        ) : paginatedReports.length === 0 ? (
          <EmptyState
            title="No reports match your filters"
            description="Adjust your search criteria or clear the filters to view all records."
            actionLabel="Reset filters"
            onAction={handleClearFilters}
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
            <table className="w-full text-left text-sm" aria-label="Administrative reports directory">
              <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">Ticket ID</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Location</th>
                  <th scope="col" className="px-4 py-3">Reporter</th>
                  <th scope="col" className="px-4 py-3">Priority</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Assignee</th>
                  <th scope="col" className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paginatedReports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary">
                      <Link href={`/reports/${rep.id}`} className="hover:underline">
                        {rep.ticketNo}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-foreground text-xs">
                      {rep.category}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      {rep.building} • {rep.room}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-foreground">
                      {rep.reporterName}
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge priority={rep.priority} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusChip status={rep.status} />
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {rep.assigneeName ? (
                        <span className="font-medium text-foreground">{rep.assigneeName}</span>
                      ) : (
                        <span className="text-muted-foreground italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1">
                      {rep.status === "SUBMITTED" && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={verifyingId === rep.id}
                          className="h-7 px-2 text-xs text-blue-600 border-blue-200 hover:bg-blue-50"
                          onClick={() => void handleVerify(rep.id)}
                        >
                          {verifyingId === rep.id ? "Verifying..." : "Verify"}
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
                        <Link href={`/reports/${rep.id}`}>View</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination Controls */}
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground bg-muted/20">
              <div>
                Showing <strong>{(currentPage - 1) * pageSize + 1}</strong> to{" "}
                <strong>{Math.min(currentPage * pageSize, totalCount)}</strong> of <strong>{totalCount}</strong> reports
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="px-2 font-medium text-foreground">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
    </div>
  )
}
