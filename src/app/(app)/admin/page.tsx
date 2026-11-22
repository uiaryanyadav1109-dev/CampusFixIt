"use client"

import * as React from "react"
import Link from "next/link"
import {
  Clock,
  Wrench,
  CheckCircle2,
  UserCheck,
  Search,
  AlertTriangle
} from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { PageHeader } from "@/components/PageHeader"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardHeader, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"
import { MOCK_REPORTS, type MockReportDetail } from "@/lib/mock-data"

const STAFF_MEMBERS = [
  { id: "staff-1", name: "Ramesh Kumar", department: "Civil & Infrastructure" },
  { id: "staff-2", name: "Manoj Singh", department: "Electrical & Maintenance" },
  { id: "staff-3", name: "Sanjay Patel", department: "IT & Network Services" },
  { id: "staff-4", name: "Anil Sharma", department: "Civil & Infrastructure" },
]

export default function AdminDashboardPage() {
  const [reports, setReports] = React.useState<MockReportDetail[]>(MOCK_REPORTS)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL")
  const [departmentFilter, setDepartmentFilter] = React.useState<string>("ALL")

  // Assignment Modal State
  const [assigningReport, setAssigningReport] = React.useState<MockReportDetail | null>(null)
  const [selectedStaff, setSelectedStaff] = React.useState("")
  const [selectedPriority, setSelectedPriority] = React.useState<PriorityType>("NORMAL")

  // Rejection Modal State
  const [rejectingReport, setRejectingReport] = React.useState<MockReportDetail | null>(null)
  const [rejectionNote, setRejectionNote] = React.useState("")

  const filteredReports = React.useMemo(() => {
    return reports.filter((rep) => {
      const matchesSearch =
        rep.ticketNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rep.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rep.building.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rep.reporterName.toLowerCase().includes(searchQuery.toLowerCase())

      if (!matchesSearch) return false
      if (statusFilter !== "ALL" && rep.status !== statusFilter) return false
      if (departmentFilter !== "ALL" && rep.departmentName !== departmentFilter) return false

      return true
    })
  }, [reports, searchQuery, statusFilter, departmentFilter])

  // Quick action: Verify report
  const handleVerify = (reportId: string) => {
    setReports(
      reports.map((r) => {
        if (r.id === reportId) {
          return {
            ...r,
            status: "VERIFIED" as ReportStatusType,
            history: [
              ...r.history,
              {
                id: `h-${Date.now()}`,
                fromStatus: r.status,
                toStatus: "VERIFIED" as ReportStatusType,
                actorName: "Estates Admin",
                actorRole: "Admin",
                timestamp: "Just now",
                note: "Report verified by department administrator.",
              },
            ],
          }
        }
        return r
      })
    )
  }

  // Confirm Assignment
  const handleConfirmAssignment = () => {
    if (!assigningReport || !selectedStaff) return
    const staff = STAFF_MEMBERS.find((s) => s.id === selectedStaff)

    setReports(
      reports.map((r) => {
        if (r.id === assigningReport.id) {
          return {
            ...r,
            status: "ASSIGNED" as ReportStatusType,
            assigneeName: staff?.name,
            priority: selectedPriority,
            history: [
              ...r.history,
              {
                id: `h-${Date.now()}`,
                fromStatus: r.status,
                toStatus: "ASSIGNED" as ReportStatusType,
                actorName: "Estates Admin",
                actorRole: "Admin",
                timestamp: "Just now",
                note: `Assigned to ${staff?.name}. Priority set to ${selectedPriority}.`,
              },
            ],
          }
        }
        return r
      })
    )
    setAssigningReport(null)
    setSelectedStaff("")
  }

  // Confirm Rejection
  const handleConfirmRejection = () => {
    if (!rejectingReport || !rejectionNote.trim()) return

    setReports(
      reports.map((r) => {
        if (r.id === rejectingReport.id) {
          return {
            ...r,
            status: "REJECTED" as ReportStatusType,
            history: [
              ...r.history,
              {
                id: `h-${Date.now()}`,
                fromStatus: r.status,
                toStatus: "REJECTED" as ReportStatusType,
                actorName: "Estates Admin",
                actorRole: "Admin",
                timestamp: "Just now",
                note: `Rejected: ${rejectionNote.trim()}`,
              },
            ],
          }
        }
        return r
      })
    )
    setRejectingReport(null)
    setRejectionNote("")
  }

  // Dashboard Stats
  const newSubmissions = reports.filter((r) => r.status === "SUBMITTED").length
  const inProgress = reports.filter((r) => r.status === "IN_PROGRESS").length
  const overdueCount = reports.filter((r) => r.priority === "CRITICAL" && r.status !== "RESOLVED").length
  const resolvedCount = reports.filter((r) => r.status === "RESOLVED").length

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Campus Facilities Triage & Admin"
          description="Review submitted property damage, assign maintenance staff, and monitor department SLA performance."
        />

        {/* Executive Metrics Overview */}
        <div className="my-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="border-border">
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                New Submissions
              </span>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-foreground">{newSubmissions}</span>
                <Clock className="h-5 w-5 text-zinc-500" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Needs verification & triage</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-destructive uppercase tracking-wider">
                Critical / SLA Alert
              </span>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-destructive">{overdueCount}</span>
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Require immediate staff action</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                In Progress
              </span>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-amber-600 dark:text-amber-400">{inProgress}</span>
                <Wrench className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Assigned & active in field</p>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Resolved (This Week)
              </span>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{resolvedCount}</span>
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">Median turnaround: 1.8 days</p>
            </CardContent>
          </Card>
        </div>

        {/* Triage Search & Filters */}
        <div className="my-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              placeholder="Search reports by ticket, category, room, or reporter..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-[180px] text-xs"
              aria-label="Filter by department"
            >
              <option value="ALL">All Departments</option>
              <option value="Civil & Infrastructure">Civil & Infrastructure</option>
              <option value="Electrical & Maintenance">Electrical & Maintenance</option>
              <option value="IT & Network Services">IT & Network Services</option>
            </Select>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-[150px] text-xs"
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="VERIFIED">Verified</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </Select>
          </div>
        </div>

        {/* Triage Table */}
        {filteredReports.length === 0 ? (
          <EmptyState
            title="No reports match your filters"
            description="Try selecting a different status or department filter."
            actionLabel="Reset filters"
            onAction={() => {
              setSearchQuery("")
              setStatusFilter("ALL")
              setDepartmentFilter("ALL")
            }}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <table className="w-full text-left text-sm" aria-label="Triage reports list">
              <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3">Ticket ID</th>
                  <th scope="col" className="px-4 py-3">Category & Location</th>
                  <th scope="col" className="px-4 py-3">Priority</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Assignee</th>
                  <th scope="col" className="px-4 py-3 text-right">Triage Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredReports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-primary">
                      <Link href={`/reports/${rep.id}`} className="hover:underline">
                        {rep.ticketNo}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-foreground">{rep.category}</p>
                      <span className="text-xs text-muted-foreground">
                        {rep.building} • {rep.room}
                      </span>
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
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs h-7 px-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                            onClick={() => handleVerify(rep.id)}
                          >
                            Verify
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs h-7 px-2 text-destructive hover:bg-destructive/10"
                            onClick={() => setRejectingReport(rep)}
                          >
                            Reject
                          </Button>
                        </>
                      )}

                      {(rep.status === "SUBMITTED" || rep.status === "VERIFIED" || rep.status === "ASSIGNED") && (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="text-xs h-7 px-2.5 font-medium"
                          onClick={() => {
                            setAssigningReport(rep)
                            setSelectedPriority(rep.priority)
                          }}
                        >
                          <UserCheck className="mr-1 h-3.5 w-3.5" />
                          <span>{rep.status === "ASSIGNED" ? "Reassign" : "Assign"}</span>
                        </Button>
                      )}

                      <Button variant="ghost" size="sm" asChild className="text-xs h-7 px-2">
                        <Link href={`/reports/${rep.id}`}>
                          <span>View</span>
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Staff Assignment Modal */}
        {assigningReport && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assign-modal-title"
          >
            <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-2xl border border-border">
              <h3 id="assign-modal-title" className="text-lg font-bold text-foreground">
                Assign Work Order
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Assign a maintenance staff member to <strong>{assigningReport.ticketNo}</strong> ({assigningReport.category}).
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="staff-select" className="text-xs font-semibold text-foreground">
                    Select Staff Member <span className="text-destructive">*</span>
                  </label>
                  <Select
                    id="staff-select"
                    value={selectedStaff}
                    onChange={(e) => setSelectedStaff(e.target.value)}
                    className="mt-1"
                  >
                    <option value="">-- Choose maintenance staff --</option>
                    {STAFF_MEMBERS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.department})
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label htmlFor="priority-select" className="text-xs font-semibold text-foreground">
                    Priority Override
                  </label>
                  <Select
                    id="priority-select"
                    value={selectedPriority}
                    onChange={(e) => setSelectedPriority(e.target.value as PriorityType)}
                    className="mt-1"
                  >
                    <option value="CRITICAL">Critical (24h SLA)</option>
                    <option value="HIGH">High (3 Working Days)</option>
                    <option value="NORMAL">Normal (5 Working Days)</option>
                    <option value="LOW">Low (10 Working Days)</option>
                  </Select>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAssigningReport(null)
                    setSelectedStaff("")
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!selectedStaff}
                  onClick={handleConfirmAssignment}
                  className="bg-primary text-primary-foreground"
                >
                  Confirm Assignment
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Rejection Modal */}
        {rejectingReport && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
          >
            <div className="w-full max-w-md rounded-xl bg-background p-6 shadow-2xl border border-border">
              <h3 id="reject-modal-title" className="text-lg font-bold text-destructive">
                Reject Damage Report
              </h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Per <code>docs/WORKFLOW.md</code>, rejecting a report requires an explicit reason note.
              </p>

              <div className="mt-4">
                <label htmlFor="reject-note" className="text-xs font-semibold text-foreground">
                  Reason for Rejection <span className="text-destructive">*</span>
                </label>
                <Textarea
                  id="reject-note"
                  placeholder="E.g. Duplicate report, invalid location, property not owned by campus."
                  value={rejectionNote}
                  onChange={(e) => setRejectionNote(e.target.value)}
                  rows={3}
                  className="mt-1 text-xs"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setRejectingReport(null)
                    setRejectionNote("")
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={!rejectionNote.trim()}
                  onClick={handleConfirmRejection}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Confirm Rejection
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
