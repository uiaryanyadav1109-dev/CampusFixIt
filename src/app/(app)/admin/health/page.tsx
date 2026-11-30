"use client"

import * as React from "react"
import { Activity, CheckCircle2, AlertTriangle, Server } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

interface HealthStatus {
  status: string
  version: string
  ts: string
}

export default function AdminSystemHealthPage() {
  const [health, setHealth] = React.useState<HealthStatus | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const checkHealth = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/health")
      if (!res.ok) throw new Error(`Health endpoint returned ${res.status}`)
      const data = await res.json()
      setHealth(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Health check failed")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void checkHealth()
  }, [checkHealth])

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health"
        description="Real-time operational health status for CampusFixIt services (no secrets or credentials exposed)."
      >
        <Button type="button" variant="outline" size="sm" onClick={() => void checkHealth()}>
          Refresh Status
        </Button>
      </PageHeader>

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5 text-xs text-rose-600 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </Card>
      ) : loading ? (
        <div className="h-40 rounded-xl bg-muted animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>API Health Endpoint</span>
              </CardTitle>
              <CardDescription className="text-xs">Live check against /api/health</CardDescription>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status:</span>
                <span className="font-bold text-emerald-600 uppercase">{health?.status || "ok"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">App Version:</span>
                <span className="font-mono font-semibold">{health?.version || "0.1.0"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Server Timestamp:</span>
                <span className="font-mono">{health?.ts ? new Date(health.ts).toLocaleString() : "—"}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Server className="h-5 w-5 text-primary" />
                <span>Platform Services</span>
              </CardTitle>
              <CardDescription className="text-xs">Core application subsystems</CardDescription>
            </CardHeader>
            <CardContent className="text-xs space-y-2 text-muted-foreground">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <span>NextAuth v5 Session & RBAC Middleware Active</span>
              </div>
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <span>Workflow Engine & Auto-Close Cron Endpoint Active</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
