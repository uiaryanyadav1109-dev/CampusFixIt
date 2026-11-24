"use client"

import * as React from "react"
import Link from "next/link"
import { Search, Plus, FileText, ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { ReportCard } from "@/components/ReportCard"
import { StatusChip } from "@/components/StatusChip"
import { PriorityBadge } from "@/components/PriorityBadge"
import { EmptyState } from "@/components/EmptyState"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MOCK_REPORTS } from "@/lib/mock-data"

export default function MyReportsPage() {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<string>("ALL")

  const filteredReports = React.useMemo(() => {
    return MOCK_REPORTS.filter((rep) => {
      const matchesSearch =
        rep.ticketNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rep.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rep.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        rep.building.toLowerCase().includes(searchQuery.toLowerCase())

      if (!matchesSearch) return false

      if (statusFilter === "ALL") return true
      if (statusFilter === "ACTIVE") {
        return ["SUBMITTED", "VERIFIED", "ASSIGNED", "IN_PROGRESS"].includes(rep.status)
      }
      return rep.status === statusFilter
    })
  }, [searchQuery, statusFilter])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <PageHeader
        title="My Submitted Reports"
        description="Track status updates, staff assignments, and resolution timelines for all your reports."
      >
        <Button asChild className="gap-2 shadow-xs font-semibold">
          <Link href="/report/new">
            <Plus className="h-4 w-4" />
            <span>New Report</span>
          </Link>
        </Button>
      </PageHeader>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search by ticket no, category, building, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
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
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 select-none ${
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

      {/* Content Area */}
      {filteredReports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports found"
          description={
            searchQuery || statusFilter !== "ALL"
              ? "No reports match your current search or status filter criteria."
              : "You have not submitted any maintenance reports yet."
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
      ) : (
        <>
          {/* Mobile Cards (Screens < 640px) */}
          <div className="grid grid-cols-1 gap-4 sm:hidden">
            {filteredReports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>

          {/* Desktop Table (Screens >= 640px) */}
          <div className="hidden sm:block overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <table className="w-full text-left text-sm" aria-label="Reports table">
              <thead className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="px-5 py-3">Ticket ID</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Location</th>
                  <th scope="col" className="px-4 py-3">Priority</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Submitted</th>
                  <th scope="col" className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredReports.map((rep) => (
                  <tr key={rep.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs font-bold text-foreground">
                        {rep.ticketNo}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-semibold text-foreground text-xs sm:text-sm">
                        {rep.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">{rep.building}</span>
                      <p className="text-[11px] text-muted-foreground">{rep.floor} • {rep.room}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityBadge priority={rep.priority} size="sm" />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusChip status={rep.status} size="sm" />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                      {rep.createdAt}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="ghost" size="sm" asChild className="h-8 gap-1 text-xs font-semibold group-hover:bg-muted/60">
                        <Link href={`/reports/${rep.id}`}>
                          <span>View</span>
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
      )}
    </div>
  )
}
