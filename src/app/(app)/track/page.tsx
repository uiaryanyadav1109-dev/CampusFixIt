"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Search, ArrowRight, FileText, Loader2 } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { EmptyState } from "@/components/EmptyState"

interface TrackedReportItem {
  id: string
  ticketNo: string
  status: ReportStatusType
  description: string
  createdAt: string
  category?: { name: string }
  location?: { building: string; room: string }
}

export default function TrackReportsPage() {
  const router = useRouter()
  const [ticketQuery, setTicketQuery] = React.useState("")
  const [searching, setSearching] = React.useState(false)
  const [searchError, setSearchError] = React.useState<string | null>(null)
  const [recentReports, setRecentReports] = React.useState<TrackedReportItem[]>([])
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    let active = true
    fetch("/api/v1/reports/mine?pageSize=10")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        if (active) setRecentReports(data.items || [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = ticketQuery.trim()
    if (!q) return
    setSearching(true)
    setSearchError(null)
    try {
      const res = await fetch(`/api/v1/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) throw new Error("Unable to search reports")
      const data = await res.json()
      const exact = (data.reports || []).find(
        (r: { ticketNo: string; id: string }) => r.ticketNo.toLowerCase() === q.toLowerCase()
      )
      const first = exact || data.reports?.[0]
      if (first) {
        router.push(`/reports/${first.id}`)
      } else {
        setSearchError(`No accessible report found matching "${q}".`)
      }
    } catch {
      setSearchError("Network error while looking up ticket.")
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Track Reports"
        description="Look up an accessible ticket by Ticket ID or jump directly into your recent reports."
      >
        <Button asChild variant="outline" size="sm">
          <Link href="/my-reports">All My Reports</Link>
        </Button>
      </PageHeader>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="text-base font-bold">Quick Ticket Lookup</CardTitle>
          <CardDescription className="text-xs">
            Enter a ticket number (e.g., CPD-2026-00001) or keyword to open its timeline.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={ticketQuery}
                onChange={(e) => setTicketQuery(e.target.value)}
                placeholder="Enter Ticket ID (e.g. CPD-2026-00001)..."
                className="pl-9 h-11"
                aria-label="Ticket ID lookup"
              />
            </div>
            <Button type="submit" disabled={searching || !ticketQuery.trim()} className="min-h-[44px] gap-2">
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              <span>Find Ticket</span>
            </Button>
          </form>
          {searchError && <p className="text-xs text-rose-600 mt-2">{searchError}</p>}
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-sm font-bold text-foreground">Your Recent Tickets</h2>
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-16 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : recentReports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No reports to track yet"
            description="Submit a campus damage report to receive a trackable Ticket ID."
            actionLabel="Report Damage"
            actionHref="/report/new"
          />
        ) : (
          <div className="space-y-2.5">
            {recentReports.map((rep) => (
              <Link
                key={rep.id}
                href={`/reports/${rep.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-primary">{rep.ticketNo}</span>
                    <span className="text-xs font-semibold text-foreground">{rep.category?.name || "Report"}</span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {rep.location ? `${rep.location.building} · ${rep.location.room} — ` : ""}
                    {rep.description}
                  </p>
                </div>
                <StatusChip status={rep.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
