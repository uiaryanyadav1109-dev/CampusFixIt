"use client"

import * as React from "react"
import Link from "next/link"
import {
  Clock,
  Wrench,
  CheckCircle2,
  UserCheck,
  Search,
  AlertTriangle,
  RotateCw,
  X,
  UserPlus,
  Ban,
  ArrowRight,
  Filter,
} from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"

interface AdminReport {
  id: string
  ticketNo: string
  category: string
  description: string
  building: string
  floor: string
  room: string
  priority: PriorityType
  status: ReportStatusType
  createdAt: string
  dueAt: string | null
  reporterName: string
  assigneeName: string | null
  departmentName: string
}

interface StaffUser {
  id: string
  name: string
  email: string
  department?: { id: string; name: string } | null
}

interface DepartmentItem {
  id: string
  name: string
}

export default function AdminDashboardPage() {
  const [reports, setReports] = React.useState<AdminReport[]>([])
  const [staffList, setStaffList] = React.useState<StaffUser[]>([])
  const [departments, setDepartments] = React.useState<DepartmentItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [refreshing, setRefreshing] = React.useState(false)

  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL")
  const [departmentFilter, setDepartmentFilter] = React.useState<string>("ALL")
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)

  // Assignment Modal State
  const [assigningReport, setAssigningReport] = React.useState<AdminReport | null>(null)
  const [selectedStaff, setSelectedStaff] = React.useState("")
  const [selectedPriority, setSelectedPriority] = React.useState<PriorityType>("NORMAL")
  const [assignmentNote, setAssignmentNote] = React.useState("")
  const [isSubmittingAssign, setIsSubmittingAssign] = React.useState(false)

  // Rejection Modal State
  const [rejectingReport, setRejectingReport] = React.useState<AdminReport | null>(null)
  const [rejectionNote, setRejectionNote] = React.useState("")
  const [isSubmittingReject, setIsSubmittingReject] = React.useState(false)

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 4000)
  }

  // Load initial data
  const loadDashboardData = React.useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const [reportsRes, staffRes, deptRes] = await Promise.all([
        fetch("/api/v1/reports?pageSize=100"),
        fetch("/api/v1/users?role=STAFF&pageSize=100"),
        fetch("/api/v1/departments"),
      ])

      if (!reportsRes.ok) {
        if (reportsRes.status === 401) {
          setError("Session expired. Please sign in.")
          return
        }
        if (reportsRes.status === 403) {
          setError("Access restricted. Administrator privileges required.")
          return
        }
        throw new Error(`Failed to load reports (Status ${reportsRes.status})`)
      }

      const reportsData = await reportsRes.json()
      setReports(reportsData.items || [])

      if (staffRes.ok) {
        const staffData = await staffRes.json()
        setStaffList(staffData.items || [])
      }

      if (deptRes.ok) {
        const deptData = await deptRes.json()
        setDepartments(deptData.items || [])
      }
    } catch (err: any) {
      console.error("Admin dashboard load error:", err)
      setError(err.message || "Failed to load dashboard data.")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  React.useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  // Real database metrics computed from loaded reports
  const metrics = React.useMemo(() => {
    const total = reports.length
    const pendingReview = reports.filter((r) => r.status === "SUBMITTED").length
    const verified = reports.filter((r) => r.status === "VERIFIED").length
    const assigned = reports.filter((r) => ["ASSIGNED", "IN_PROGRESS"].includes(r.status)).length
    const resolved = reports.filter((r) => ["RESOLVED", "CLOSED"].includes(r.status)).length
    return { total, pendingReview, verified, assigned, resolved }
  }, [reports])

  // Quick Action: Verify Report
  const handleVerify = async (reportId: string) => {
    try {
      const res = await fetch(`/api/v1/reports/${reportId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "VERIFIED",
          note: "Report verified by department administrator.",
        }),
      })

      if (!res.ok) {
        const errJson = await res.json()
        throw new Error(errJson.error?.message || "Failed to verify report")
      }

      showToast("Report marked as VERIFIED.")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Error verifying report.")
    }
  }

  // Confirm Assignment
  const handleConfirmAssignment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assigningReport || !selectedStaff) {
      showToast("Please select a maintenance staff member.")
      return
    }

    try {
      setIsSubmittingAssign(true)
      const staffMember = staffList.find((s) => s.id === selectedStaff)
      const note = assignmentNote.trim()
        ? assignmentNote.trim()
        : `Assigned to ${staffMember?.name || "technician"}`

      const res = await fetch(`/api/v1/reports/${assigningReport.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "ASSIGNED",
          assigneeId: selectedStaff,
          priority: selectedPriority,
          note,
        }),
      })

      if (!res.ok) {
        const errJson = await res.json()
        throw new Error(errJson.error?.message || "Failed to assign report")
      }

      showToast(`Work order assigned to ${staffMember?.name || "technician"}.`)
      setAssigningReport(null)
      setSelectedStaff("")
      setAssignmentNote("")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Error assigning report.")
    } finally {
      setIsSubmittingAssign(false)
    }
  }

  // Confirm Rejection
  const handleConfirmRejection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rejectingReport || !rejectionNote.trim()) {
      showToast("A rejection reason is mandatory.")
      return
    }

    try {
      setIsSubmittingReject(true)
      const res = await fetch(`/api/v1/reports/${rejectingReport.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: "REJECTED",
          reason: rejectionNote.trim(),
        }),
      })

      if (!res.ok) {
        const errJson = await res.json()
        throw new Error(errJson.error?.message || "Failed to reject report")
      }

      showToast("Report has been rejected.")
      setRejectingReport(null)
      setRejectionNote("")
      loadDashboardData()
    } catch (err: any) {
      showToast(err.message || "Error rejecting report.")
    } finally {
      setIsSubmittingReject(false)
    }
  }

  const filteredReports = React.useMemo(() => {
    return reports.filter((rep) => {
      const q = searchQuery.toLowerCase()
      const matchesSearch =
        rep.ticketNo.toLowerCase().includes(q) ||
        rep.category.toLowerCase().includes(q) ||
        rep.building.toLowerCase().includes(q) ||
        rep.room.toLowerCase().includes(q) ||
        rep.reporterName.toLowerCase().includes(q) ||
        rep.description.toLowerCase().includes(q)

      if (!matchesSearch) return false

      if (statusFilter !== "ALL") {
        if (statusFilter === "TRIAGE") {
          if (rep.status !== "SUBMITTED") return false
        } else if (statusFilter === "ACTIVE") {
          if (!["VERIFIED", "ASSIGNED", "IN_PROGRESS"].includes(rep.status)) return false
        } else if (rep.status !== statusFilter) {
          return false
        }
      }

      if (departmentFilter !== "ALL" && rep.departmentName !== departmentFilter) {
        return false
      }

      return true
    })
  }, [reports, searchQuery, statusFilter, departmentFilter])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="Campus Operations & Triage"
        description="Verify incoming damage complaints, assign maintenance staff, set repair priorities, and monitor resolution status."
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setRefreshing(true)
            loadDashboardData()
          }}
          disabled={loading || refreshing}
          className="h-9 gap-1.5 text-xs font-medium"
        >
          <RotateCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </PageHeader>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-amber-600 dark:text-amber-400">Needs Triage</p>
            <Clock className="h-4 w-4 text-amber-600/70 dark:text-amber-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.pendingReview}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Unverified submissions</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-purple-600 dark:text-purple-400">Needs Staff</p>
            <UserCheck className="h-4 w-4 text-purple-600/70 dark:text-purple-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.verified}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Verified, ready for assignment</p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-blue-600 dark:text-blue-400">In Maintenance</p>
            <Wrench className="h-4 w-4 text-blue-600/70 dark:text-blue-400/70" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{loading ? "—" : metrics.assigned}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">Assigned or in progress</p>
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

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search ticket, reporter, category, building, room..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-9 text-xs"
            aria-label="Search reports"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {departments.length > 0 && (
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-foreground"
              aria-label="Filter by department"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          )}

          <div className="flex flex-wrap items-center gap-1" role="tablist">
            {[
              { id: "ALL", label: "All" },
              { id: "TRIAGE", label: "Needs Triage" },
              { id: "VERIFIED", label: "Verified" },
              { id: "ACTIVE", label: "In Maintenance" },
              { id: "RESOLVED", label: "Resolved" },
            ].map((tab) => {
              const isSelected = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors select-none ${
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
      </div>

      {/* Toast Alert */}
      {toastMessage && (
        <div className="rounded-md bg-foreground text-background px-4 py-2.5 text-xs font-medium shadow-md">
          {toastMessage}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={loadDashboardData} className="h-7 text-xs">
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

      {/* Empty State */}
      {!loading && !error && filteredReports.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={searchQuery || statusFilter !== "ALL" ? "No matching reports" : "Triage queue clear"}
          description={
            searchQuery || statusFilter !== "ALL"
              ? "No reports match your active search terms or filters."
              : "All campus damage complaints have been processed."
          }
          actionLabel={searchQuery || statusFilter !== "ALL" ? "Clear all filters" : undefined}
          onAction={
            searchQuery || statusFilter !== "ALL"
              ? () => {
                  setSearchQuery("")
                  setStatusFilter("ALL")
                  setDepartmentFilter("ALL")
                }
              : undefined
          }
        />
      ) : !loading && !error ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xs">
          <table className="w-full text-left text-sm" aria-label="Triage reports table">
            <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Ticket ID</th>
                <th scope="col" className="px-4 py-3">Category & Details</th>
                <th scope="col" className="px-4 py-3">Location</th>
                <th scope="col" className="px-3 py-3">Priority</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Assignee</th>
                <th scope="col" className="px-4 py-3">Reporter</th>
                <th scope="col" className="px-4 py-3 text-right">Triage Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredReports.map((rep) => (
                <tr key={rep.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {rep.ticketNo}
                    </span>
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
                    <PriorityBadge priority={rep.priority} size="sm" />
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
                  <td className="px-4 py-3.5 text-xs text-muted-foreground">
                    {rep.reporterName}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
                      {rep.status === "SUBMITTED" && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleVerify(rep.id)}
                            className="h-7 text-xs font-medium px-2.5"
                          >
                            Verify
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setRejectingReport(rep)}
                            className="h-7 text-xs font-medium px-2"
                            title="Reject report"
                          >
                            Reject
                          </Button>
                        </>
                      )}

                      {["VERIFIED", "ASSIGNED"].includes(rep.status) && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setAssigningReport(rep)
                            setSelectedPriority(rep.priority)
                          }}
                          className="h-7 text-xs font-medium px-2 gap-1"
                        >
                          <UserPlus className="h-3 w-3" />
                          <span>{rep.status === "ASSIGNED" ? "Reassign" : "Assign"}</span>
                        </Button>
                      )}

                      <Button variant="ghost" size="sm" asChild className="h-7 text-xs px-2">
                        <Link href={`/reports/${rep.id}`}>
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
      ) : null}

      {/* Staff Assignment Modal */}
      {assigningReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">Assign Maintenance Technician</h2>
                <p className="text-xs text-muted-foreground">Ticket {assigningReport.ticketNo} • {assigningReport.category}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setAssigningReport(null)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleConfirmAssignment} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-foreground mb-1">
                  Select Staff Member <span className="text-destructive">*</span>
                </label>
                <select
                  value={selectedStaff}
                  onChange={(e) => setSelectedStaff(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                  required
                >
                  <option value="">Choose technician...</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.department?.name || "General Maintenance"})
                    </option>
                  ))}
                </select>
                {staffList.length === 0 && (
                  <p className="mt-1 text-[11px] text-amber-600">
                    No active staff users found. Create staff in Super Admin Settings first.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-medium text-foreground mb-1">Assign SLA Priority</label>
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value as PriorityType)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                >
                  <option value="LOW">LOW (10 business days)</option>
                  <option value="NORMAL">NORMAL (5 business days)</option>
                  <option value="HIGH">HIGH (3 business days)</option>
                  <option value="CRITICAL">CRITICAL (24 hours)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-foreground mb-1">Assignment Instructions (Optional)</label>
                <Textarea
                  value={assignmentNote}
                  onChange={(e) => setAssignmentNote(e.target.value)}
                  placeholder="Special instructions or safety precautions for the technician..."
                  className="h-20 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/80">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAssigningReport(null)}
                  disabled={isSubmittingAssign}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingAssign || !selectedStaff}
                  className="text-xs font-medium"
                >
                  {isSubmittingAssign ? "Assigning..." : "Confirm Assignment"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectingReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border/80 pb-3">
              <div>
                <h2 className="text-base font-semibold text-destructive flex items-center gap-1.5">
                  <Ban className="h-4 w-4" />
                  <span>Reject Damage Report</span>
                </h2>
                <p className="text-xs text-muted-foreground">Ticket {rejectingReport.ticketNo}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRejectingReport(null)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleConfirmRejection} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-foreground mb-1">
                  Rejection Reason <span className="text-destructive">*</span>
                </label>
                <Textarea
                  value={rejectionNote}
                  onChange={(e) => setRejectionNote(e.target.value)}
                  placeholder="Explain clearly to the reporter why this report cannot be actioned (e.g., duplicate, outside campus scope, insufficient details)..."
                  className="h-24 text-xs"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/80">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setRejectingReport(null)}
                  disabled={isSubmittingReject}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="destructive"
                  disabled={isSubmittingReject || !rejectionNote.trim()}
                  className="text-xs font-medium"
                >
                  {isSubmittingReject ? "Rejecting..." : "Confirm Rejection"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
