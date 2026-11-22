"use client"

import * as React from "react"
import Link from "next/link"
import { Search, Plus, FileText } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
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
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="My Submitted Reports"
          description="Track the status, timeline updates, and maintenance progress of your reported issues."
        >
          <Button asChild className="gap-2">
            <Link href="/report/new">
              <Plus className="h-4 w-4" />
              <span>New Report</span>
            </Link>
          </Button>
        </PageHeader>

        {/* Filter & Search Bar */}
        <div className="my-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <Input
              placeholder="Search by ticket no, category, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              aria-label="Search my reports"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by report status">
            {[
              { id: "ALL", label: "All" },
              { id: "ACTIVE", label: "Active" },
              { id: "IN_PROGRESS", label: "In Progress" },
              { id: "RESOLVED", label: "Resolved" },
              { id: "CLOSED", label: "Closed" },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === tab.id
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        {filteredReports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No reports found"
            description={
              searchQuery || statusFilter !== "ALL"
                ? "No reports match your current search or status filter."
                : "You have not submitted any maintenance reports yet."
            }
            actionLabel={searchQuery || statusFilter !== "ALL" ? "Clear filters" : "Report an issue"}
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
                <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3">Ticket ID</th>
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3">Location</th>
                    <th scope="col" className="px-4 py-3">Priority</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Reported</th>
                    <th scope="col" className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredReports.map((rep) => (
                    <tr key={rep.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-foreground">
                        {rep.ticketNo}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-foreground">
                        {rep.category}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        {rep.building} • {rep.room}
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={rep.priority} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusChip status={rep.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        {rep.createdAt}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Button variant="ghost" size="sm" asChild className="text-xs font-semibold">
                          <Link href={`/reports/${rep.id}`}>View</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
