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
  Legend, 
  ResponsiveContainer,
  LineChart,
  Line,
  Cell
} from "recharts"
import { ArrowLeft, Download, TrendingUp, Clock, ShieldCheck } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"

// Operational analytics data with exact design system tokens
const STATUS_DATA = [
  { name: "Submitted", count: 12, fill: "#64748B" },
  { name: "Verified", count: 8, fill: "#3157D5" },
  { name: "Assigned", count: 15, fill: "#6476B8" },
  { name: "In Progress", count: 18, fill: "#C18424" },
  { name: "Resolved", count: 42, fill: "#16835D" },
  { name: "Closed", count: 29, fill: "#475569" },
  { name: "Rejected", count: 6, fill: "#D34D54" },
]

const CATEGORY_DATA = [
  { category: "Electrical", count: 34 },
  { category: "Plumbing", count: 28 },
  { category: "Furniture", count: 19 },
  { category: "Civil & Masonry", count: 15 },
  { category: "Lab Equipment", count: 11 },
  { category: "IT & Network", count: 17 },
  { category: "Sanitation", count: 6 },
]

const WEEKLY_TREND_DATA = [
  { week: "Week 1", submitted: 24, resolved: 19 },
  { week: "Week 2", submitted: 31, resolved: 27 },
  { week: "Week 3", submitted: 28, resolved: 32 },
  { week: "Week 4", submitted: 35, resolved: 34 },
  { week: "Week 5", submitted: 22, resolved: 26 },
]

const SLA_PERFORMANCE_DATA = [
  { priority: "Critical", targetHours: 24, actualAvgHours: 18 },
  { priority: "High", targetHours: 72, actualAvgHours: 46 },
  { priority: "Normal", targetHours: 120, actualAvgHours: 82 },
  { priority: "Low", targetHours: 240, actualAvgHours: 140 },
]

export default function AdminAnalyticsPage() {
  const handleExportCSV = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      "Category,Reports\n" +
      CATEGORY_DATA.map((e) => `"${e.category}",${e.count}`).join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `campusfixit_analytics_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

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
        description="Real-time reporting velocity, category volume breakdown, and resolution SLA metrics."
      >
        <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-2 text-xs font-semibold shadow-2xs">
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </Button>
      </PageHeader>

      {/* High-Level Summary Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="interactive-hover">
          <CardHeader className="pb-2">
            <span className="text-xs font-semibold text-muted-foreground">Total Reports Logged</span>
            <p className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground mt-1">130</p>
          </CardHeader>
          <CardContent>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="h-3 w-3" />
              <span>+14% vs last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="interactive-hover">
          <CardHeader className="pb-2">
            <span className="text-xs font-semibold text-muted-foreground">Resolved Tickets</span>
            <p className="font-heading text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">71</p>
          </CardHeader>
          <CardContent>
            <span className="text-[11px] text-muted-foreground font-medium">54.6% resolution rate</span>
          </CardContent>
        </Card>

        <Card className="interactive-hover">
          <CardHeader className="pb-2">
            <span className="text-xs font-semibold text-muted-foreground">Median Resolution Time</span>
            <p className="font-heading text-2xl sm:text-3xl font-extrabold text-foreground mt-1">1.8 Days</p>
          </CardHeader>
          <CardContent>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <Clock className="h-3 w-3" />
              <span>Inside 5-day SLA target</span>
            </div>
          </CardContent>
        </Card>

        <Card className="interactive-hover">
          <CardHeader className="pb-2">
            <span className="text-xs font-semibold text-muted-foreground">SLA Compliance</span>
            <p className="font-heading text-2xl sm:text-3xl font-extrabold text-primary mt-1">92.4%</p>
          </CardHeader>
          <CardContent>
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
              <ShieldCheck className="h-3 w-3" />
              <span>Exceeds 90% benchmark</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 2x2 Grid of Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Reports by Status */}
        <Card className="border border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base font-bold">1. Reports by Lifecycle Status</CardTitle>
            <CardDescription className="text-xs">
              Current distribution across the 7 formal workflow statuses.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={STATUS_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="name" fontSize={11} angle={-25} textAnchor="end" height={40} stroke="#94A3B8" />
                <YAxis fontSize={11} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "var(--shadow-card)",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {STATUS_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart 2: Reports by Category */}
        <Card className="border border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base font-bold">2. Maintenance by Category</CardTitle>
            <CardDescription className="text-xs">
              Breakdown of equipment and structural failure reports by trade category.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CATEGORY_DATA} layout="vertical" margin={{ top: 10, right: 20, left: 30, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" fontSize={11} stroke="#94A3B8" />
                <YAxis dataKey="category" type="category" fontSize={11} width={100} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "var(--shadow-card)",
                  }}
                />
                <Bar dataKey="count" fill="#3157D5" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart 3: Weekly Submission vs Resolution Velocity */}
        <Card className="border border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base font-bold">3. Weekly Throughput Velocity</CardTitle>
            <CardDescription className="text-xs">
              Volume of incoming new reports vs. maintenance tickets resolved per week.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={WEEKLY_TREND_DATA} margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="week" fontSize={11} stroke="#94A3B8" />
                <YAxis fontSize={11} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "var(--shadow-card)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Line type="monotone" dataKey="submitted" stroke="#C18424" strokeWidth={2.5} name="Submitted" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="resolved" stroke="#16835D" strokeWidth={2.5} name="Resolved" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Chart 4: SLA Target vs Actual Performance */}
        <Card className="border border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base font-bold">4. SLA Resolution Compliance (Hours)</CardTitle>
            <CardDescription className="text-xs">
              Target resolution SLA allowance vs. actual average repair time by priority.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SLA_PERFORMANCE_DATA} margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="priority" fontSize={11} stroke="#94A3B8" />
                <YAxis fontSize={11} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "var(--shadow-card)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar dataKey="targetHours" fill="#6476B8" name="SLA Limit (h)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actualAvgHours" fill="#16835D" name="Actual Avg (h)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
