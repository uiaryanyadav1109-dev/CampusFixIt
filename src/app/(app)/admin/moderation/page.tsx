"use client"

import * as React from "react"
import Link from "next/link"
import { Flag, CheckCircle2, EyeOff, Trash2, ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"

interface FlaggedPostItem {
  id: string
  reason: string
  status: string
  createdAt: string
  reporter: { id: string; name: string; email: string }
  post: {
    id: string
    title: string
    description: string
    category: string
    building: string
    status: string
    author: { id: string; name: string }
  }
}

export default function AdminModerationPage() {
  const [items, setItems] = React.useState<FlaggedPostItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [actingId, setActingId] = React.useState<string | null>(null)

  const loadQueue = React.useCallback(async () => {
    try {
      const res = await fetch("/api/v1/community/reports")
      if (!res.ok) {
        throw new Error(res.status === 403 ? "Forbidden: Admin access required." : "Failed to load moderation queue.")
      }
      const data = await res.json()
      setItems(data.items || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading queue")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadQueue()
  }, [loadQueue])

  const handleDecision = async (postReportId: string, decision: "DISMISS" | "HIDE_POST" | "REMOVE_POST") => {
    setActingId(postReportId)
    try {
      const res = await fetch("/api/v1/community/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postReportId, decision }),
      })
      if (res.ok) {
        await loadQueue()
      }
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Community Moderation"
        description="Review flagged community posts and enforce the CampusFixIt Community Guidelines."
      />

      {error ? (
        <Card className="p-6 border-rose-500/30 bg-rose-500/5 text-sm text-rose-600">{error}</Card>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No flagged content"
          description="Community posts reported by campus members will appear here for review."
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id} className="border-border bg-card">
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                        Report: {item.status}
                      </span>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        Post: {item.post.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-foreground">{item.post.title}</h3>
                    <p className="text-xs text-muted-foreground">{item.post.description}</p>
                    <p className="text-xs text-rose-600 dark:text-rose-400 font-medium pt-1">
                      Flag reason: {item.reason}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Posted by {item.post.author.name} · Reported by {item.reporter.name} on{" "}
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button asChild variant="outline" size="sm" className="text-xs gap-1">
                      <Link href={`/community/${item.post.id}`}>
                        <span>Inspect</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    {item.status === "PENDING" && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={actingId === item.id}
                          onClick={() => handleDecision(item.id, "DISMISS")}
                          className="text-xs gap-1"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Dismiss</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={actingId === item.id}
                          onClick={() => handleDecision(item.id, "HIDE_POST")}
                          className="text-xs gap-1 text-amber-600"
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>Hide Post</span>
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={actingId === item.id}
                          onClick={() => handleDecision(item.id, "REMOVE_POST")}
                          className="text-xs gap-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
