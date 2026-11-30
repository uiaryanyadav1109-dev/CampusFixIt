"use client"

import * as React from "react"
import Link from "next/link"
import { Users, Wrench, Building2, Mail } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"

interface StaffMember {
  id: string
  name: string
  email: string
  department?: { id: string; name: string } | null
}

export default function AdminStaffManagementPage() {
  const [staff, setStaff] = React.useState<StaffMember[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    fetch("/api/v1/users/staff")
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(res.status === 403 ? "Admin privileges required." : "Unable to load staff directory.")
        }
        return res.json()
      })
      .then((data) => {
        if (active) setStaff(data.items || [])
      })
      .catch((err: Error) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        description="Active maintenance technicians scoped to your administrative access."
      >
        <Button asChild variant="outline" size="sm">
          <Link href="/admin">Back to Admin Triage</Link>
        </Button>
      </PageHeader>

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5 text-xs text-rose-600">{error}</Card>
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : staff.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No active staff found"
          description="Maintenance staff accounts assigned to your department will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff.map((member) => (
            <Card key={member.id} className="border-border bg-card">
              <CardContent className="p-5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Wrench className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-foreground truncate">{member.name}</h3>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <Mail className="h-3 w-3 shrink-0" />
                      <span className="truncate">{member.email}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1 border-t border-border">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  <span>{member.department?.name || "General Maintenance"}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
