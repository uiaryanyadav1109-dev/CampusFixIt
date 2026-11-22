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
import { ArrowLeft, Download } from "lucide-react"
import { AppHeader } from "@/components/AppHeader"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"

// Sample realistic operational analytics data
const STATUS_DATA = [
  { name: "Submitted", count: 12, fill: "#64748B" },
  { name: "Verified", count: 8, fill: "#1D4ED8" },
  { name: "Assigned", count: 15, fill: "#4338CA" },
  { name: "In Progress", count: 18, fill: "#D97706" },
  { name: "Resolved", count: 42, fill: "#166534" },
  { name: "Closed", count: 29, fill: "#334155" },
  { name: "Rejected", count: 6, fill: "#B91C1C" },
]

const CATEGORY_DATA = [
  { category: "Electrical", count: 34 },
  { category: "Plumbing", count: 28 },
  { category: "Furniture", count: 19 },
  { category: "Civil", count: 15 },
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
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-muted-foreground">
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
          <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-2 text-xs">
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </Button>
        </PageHeader>

        {/* High-Level Summary Stat Cards */}
        <div className="my-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-muted-foreground">Total Reports Logged</span>
              <p className="text-2xl font-bold text-foreground">130</p>
            </CardHeader>
            <CardContent>
              <span className="text-xs text-emerald-600 font-medium">+14% vs last month</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-muted-foreground">Resolved Tickets</span>
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">71</p>
            </CardHeader>
            <CardContent>
              <span className="text-xs text-muted-foreground">54.6% resolution rate</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-muted-foreground">Median Resolution Time</span>
              <p className="text-2xl font-bold text-foreground">1.8 Days</p>
            </CardHeader>
            <CardContent>
              <span className="text-xs text-emerald-600 font-medium">Inside 5-day SLA target</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <span className="text-xs font-semibold text-muted-foreground">SLA Compliance</span>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">92.4%</p>
            </CardHeader>
            <CardContent>
              <span className="text-xs text-muted-foreground">Exceeds 90% benchmark</span>
            </CardContent>
          </Card>
        </div>

        {/* 2x2 Grid of Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Chart 1: Reports by Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">1. Reports by Lifecycle Status</CardTitle>
              <CardDescription className="text-xs">
                Current volume of reports across the 7 formal workflow statuses.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={STATUS_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" fontSize={11} angle={-25} textAnchor="end" height={40} />
                  <YAxis fontSize={11} />
                  <Tooltip />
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
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">2. Maintenance by Category</CardTitle>
              <CardDescription className="text-xs">
                Breakdown of equipment and structural failure reports by trade category.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={CATEGORY_DATA} layout="vertical" margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" fontSize={11} />
                  <YAxis dataKey="category" type="category" fontSize={11} width={90} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#1D4ED8" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 3: Weekly Submission vs Resolution Velocity */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">3. Weekly Throughput Velocity</CardTitle>
              <CardDescription className="text-xs">
                Volume of incoming new reports vs. maintenance tickets resolved per week.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={WEEKLY_TREND_DATA} margin={{ top: 10, right: 20, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="week" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                  <Line type="monotone" dataKey="submitted" stroke="#D97706" strokeWidth={2} name="Submitted" />
                  <Line type="monotone" dataKey="resolved" stroke="#166534" strokeWidth={2} name="Resolved" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Chart 4: SLA Target vs Actual Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-bold">4. SLA Resolution Compliance (Hours)</CardTitle>
              <CardDescription className="text-xs">
                Target resolution SLA allowance vs. actual average repair time by priority.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SLA_PERFORMANCE_DATA} margin={{ top: 10, right: 20, left: -10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="priority" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                  <Bar dataKey="targetHours" fill="#64748B" name="Target SLA (Hours)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="actualAvgHours" fill="#166534" name="Actual Average (Hours)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Accessible Data Tables (for Screen Readers & Keyboard Access) */}
        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Accessible Data Breakdown</CardTitle>
              <CardDescription className="text-xs">
                Tabular representation of all charted metric data for accessibility compliance (WCAG 2.1 AA).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <h4 className="text-xs font-bold text-foreground mb-2">Category Totals</h4>
                  <ul className="divide-y divide-border text-xs">
                    {CATEGORY_DATA.map((c) => (
                      <li key={c.category} className="flex justify-between py-1.5">
                        <span className="text-muted-foreground">{c.category}</span>
                        <span className="font-semibold text-foreground">{c.count} tickets</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground mb-2">Priority SLA Performance</h4>
                  <ul className="divide-y divide-border text-xs">
                    {SLA_PERFORMANCE_DATA.map((s) => (
                      <li key={s.priority} className="flex justify-between py-1.5">
                        <span className="text-muted-foreground">{s.priority} Priority</span>
                        <span className="font-semibold text-foreground">
                          {s.actualAvgHours}h avg (Target: {s.targetHours}h)
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
