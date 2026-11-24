"use client"

import * as React from "react"
import Link from "next/link"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
} from "recharts"
import { ArrowLeft, Download, TrendingUp, Clock, ShieldCheck, FileText } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"

interface AnalyticsData {
  summary: {
    totalReports: number
    pendingVerification: number
    verifiedReports: number
    assignedReports: number
    inProgressReports: number
    resolvedReports: number
    closedReports: number
    rejectedReports: number
    resolutionRate: number
    avgResolutionTimeHours: number | null
    overdueReports: number
  }
  statusData: Array<{ name: string; count: number; fill: string }>
  categoryData: Array<{ category: string; count: number }>
  departmentData: Array<{ department: string; count: number }>
  buildingData: Array<{ building: string; count: number }>
  monthlyTrendData: Array<{ month: string; submitted: number; resolved: number }>
  priorityData: Array<{ priority: string; count: number; fill: string }>
}

const EMPTY_ANALYTICS: AnalyticsData = {
  summary: {
    totalReports: 0,
    pendingVerification: 0,
    verifiedReports: 0,
    assignedReports: 0,
    inProgressReports: 0,
    resolvedReports: 0,
    closedReports: 0,
    rejectedReports: 0,
    resolutionRate: 0,
    avgResolutionTimeHours: null,
    overdueReports: 0,
  },
  statusData: [],
  categoryData: [],
  departmentData: [],
  buildingData: [],
  monthlyTrendData: [],
  priorityData: [],
}

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = React.useState(true)
  const [departmentFilter, setDepartmentFilter] = React.useState("ALL")
  const [departments, setDepartments] = React.useState<Array<{ id: string; name: string }>>([])
  const [data, setData] = React.useState<AnalyticsData>(EMPTY_ANALYTICS)
  const [error, setError] = React.useState<string | null>(null)

  // Fetch departments list
  React.useEffect(() => {
    fetch("/api/v1/departments")
      .then((r) => r.json())
      .then((res) => {
        if (res.items) setDepartments(res.items)
      })
      .catch((err) => console.warn("Could not load departments:", err))
  }, [])

  // Fetch live analytics metrics
  const fetchAnalytics = React.useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const url =
        departmentFilter !== "ALL"
          ? `/api/v1/analytics?departmentId=${encodeURIComponent(departmentFilter)}`
          : "/api/v1/analytics"

      const res = await fetch(url)
      if (!res.ok) {
        throw new Error(`Failed to load analytics (Status ${res.status})`)
      }
      const json = await res.json()
      if (json && json.summary) {
        setData(json)
      } else {
        setData(EMPTY_ANALYTICS)
      }
    } catch (err: any) {
      console.error("Analytics fetch error:", err)
      setError(err.message || "Failed to load operational analytics.")
    } finally {
      setLoading(false)
    }
  }, [departmentFilter])

  React.useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  const handleExportCSV = () => {
    if (!data.categoryData || data.categoryData.length === 0) return
    const csvContent =
      "data:text/csv;charset=utf-8," +
      "Category,Reports\n" +
      data.categoryData.map((e) => `"${e.category}",${e.count}`).join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `campusfixit_analytics_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const hasData = data.summary.totalReports > 0

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <Link href="/admin">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Admin Triage</span>
          </Link>
        </Button>
      </div>

      <PageHeader
        title="Campus Facilities Operational Analytics"
        description="Real-time reporting velocity, category volume breakdown, and resolution SLA metrics computed from live database records."
      >
        <div className="flex items-center gap-2">
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-xs font-semibold text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring shadow-2xs"
            aria-label="Filter analytics by department"
          >
            <option value="ALL">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            disabled={!hasData}
            className="gap-2 text-xs font-semibold shadow-2xs"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        </div>
      </PageHeader>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive flex items-center justify-between">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={fetchAnalytics} className="h-7 text-xs">
            Retry
          </Button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Total Reports</span>
            <FileText className="h-4 w-4 text-muted-foreground/60" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground mt-2">
            {loading ? "…" : data.summary.totalReports}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {data.summary.pendingVerification} pending review
          </p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Resolved Tickets</span>
            <TrendingUp className="h-4 w-4 text-emerald-600/70 dark:text-emerald-400/70" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
            {loading ? "…" : data.summary.resolvedReports + data.summary.closedReports}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {data.summary.resolutionRate}% resolution rate
          </p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Avg Turnaround</span>
            <Clock className="h-4 w-4 text-blue-600/70 dark:text-blue-400/70" />
          </div>
          <p className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground mt-2">
            {loading
              ? "…"
              : data.summary.avgResolutionTimeHours !== null
              ? `${Math.round((data.summary.avgResolutionTimeHours / 24) * 10) / 10}d`
              : "—"}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {data.summary.avgResolutionTimeHours !== null
              ? `${data.summary.avgResolutionTimeHours} hrs avg resolution`
              : "No closures yet"}
          </p>
        </Card>

        <Card className="p-4 border-border/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Overdue SLAs</span>
            <ShieldCheck className="h-4 w-4 text-destructive/70" />
          </div>
          <p
            className={`font-heading text-2xl sm:text-3xl font-extrabold mt-2 ${
              data.summary.overdueReports > 0 ? "text-destructive" : "text-foreground"
            }`}
          >
            {loading ? "…" : data.summary.overdueReports}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {data.summary.overdueReports === 0 ? "All within SLA target" : "Requires attention"}
          </p>
        </Card>
      </div>

      {/* Main Visualizations */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-lg border border-border bg-muted/20 animate-pulse" />
          <div className="h-72 rounded-lg border border-border bg-muted/20 animate-pulse" />
          <div className="h-72 rounded-lg border border-border bg-muted/20 animate-pulse" />
          <div className="h-72 rounded-lg border border-border bg-muted/20 animate-pulse" />
        </div>
      ) : !hasData ? (
        <EmptyState
          icon={FileText}
          title="No operational data recorded"
          description={
            departmentFilter !== "ALL"
              ? "No damage reports have been submitted for this department yet."
              : "Reports submitted by students and campus faculty will automatically populate live velocity and SLA analytics here."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Chart 1: Reports by Status */}
          <Card className="border border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">1. Reports by Lifecycle Status</CardTitle>
              <CardDescription className="text-xs">
                Current distribution across formal workflow statuses.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.statusData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border/60" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" interval={0} stroke="currentColor" className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="currentColor" className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {data.statusData.map((entry, index) => (
                      <Cell key={`status-cell-${index}`} fill={entry.fill || "#26734D"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 2: Reports by Category */}
          <Card className="border border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">2. Reports by Issue Category</CardTitle>
              <CardDescription className="text-xs">
                Damage volume categorized by campus maintenance domain.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border/60" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" interval={0} stroke="currentColor" className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="currentColor" className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" fill="#26734D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 3: Monthly Reporting & Resolution Trend */}
          <Card className="border border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">3. Reporting vs Resolution Velocity</CardTitle>
              <CardDescription className="text-xs">
                Monthly intake vs closure velocity over time.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.monthlyTrendData} margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border/60" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="currentColor" className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="currentColor" className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Line type="monotone" dataKey="submitted" stroke="#5685A5" strokeWidth={2} dot={{ r: 3 }} name="Submitted" />
                  <Line type="monotone" dataKey="resolved" stroke="#26734D" strokeWidth={2} dot={{ r: 3 }} name="Resolved" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 4: Priority Distribution */}
          <Card className="border border-border bg-card">
            <CardHeader>
              <CardTitle className="text-base font-bold">4. Priority Breakdown</CardTitle>
              <CardDescription className="text-xs">
                Distribution of reports by assigned SLA urgency.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.priorityData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-border/60" />
                  <XAxis dataKey="priority" tick={{ fontSize: 11 }} stroke="currentColor" className="text-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} stroke="currentColor" className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "0.5rem",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {data.priorityData.map((entry, index) => (
                      <Cell key={`prio-cell-${index}`} fill={entry.fill || "#26734D"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
