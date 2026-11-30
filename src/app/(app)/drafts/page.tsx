"use client"

import * as React from "react"
import Link from "next/link"
import { FileText, PlusCircle, Trash2, ArrowRight, Clock, MapPin, AlertTriangle } from "lucide-react"
import { PageHeader } from "@/components/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { EmptyState } from "@/components/EmptyState"

interface DraftAttachmentItem {
  id: string
  key: string
  filename: string
  url: string
}

interface DraftItem {
  id: string
  title: string | null
  description: string | null
  categoryName: string | null
  building: string | null
  floor: string | null
  room: string | null
  currentStep: number
  progress: number
  lastAutosavedAt: string | null
  updatedAt: string
  attachments: DraftAttachmentItem[]
}

export default function DraftsPage() {
  const [drafts, setDrafts] = React.useState<DraftItem[]>([])
  const [loading, setLoading] = React.useState(true)
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let active = true
    fetch("/api/v1/drafts")
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        if (active) setDrafts(data.items || [])
      })
      .catch(() => {
        if (active) setError("Unable to load saved drafts.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/v1/drafts/${id}`, { method: "DELETE" })
      if (res.ok) {
        setDrafts((prev) => prev.filter((d) => d.id !== id))
        setConfirmDeleteId(null)
      } else {
        setError("Failed to delete draft. Please try again.")
      }
    } catch {
      setError("Network error while deleting draft.")
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Report Drafts"
        description="Continue unfinished damage reports from where you left off. Drafts remain private until submitted."
      >
        <Button asChild className="gap-2">
          <Link href="/report/new">
            <PlusCircle className="h-4 w-4" />
            <span>Create Report</span>
          </Link>
        </Button>
      </PageHeader>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : drafts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No saved drafts"
          description="When you start reporting campus damage, your progress and photos are automatically saved here."
          actionLabel="Create report"
          actionHref="/report/new"
        />
      ) : (
        <div className="space-y-4">
          {drafts.map((draft) => {
            const thumb = draft.attachments[0]?.url
            const label =
              draft.title?.trim() ||
              (draft.categoryName ? `${draft.categoryName} Issue Draft` : "Untitled Damage Report Draft")
            const locationText = [draft.building, draft.floor, draft.room].filter(Boolean).join(" · ")
            const isConfirming = confirmDeleteId === draft.id

            return (
              <Card key={draft.id} className="border-border bg-card">
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    {thumb ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumb}
                        alt="Draft thumbnail"
                        className="h-16 w-16 rounded-lg object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-muted-foreground">
                        <FileText className="h-6 w-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-foreground truncate">{label}</h3>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          Step {draft.currentStep} of 4
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {draft.categoryName && <span>Category: {draft.categoryName}</span>}
                        {locationText && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {locationText}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Updated {new Date(draft.lastAutosavedAt || draft.updatedAt).toLocaleString()}
                        </span>
                      </div>

                      {/* Completion Progress Bar */}
                      <div className="max-w-xs space-y-1 pt-1">
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>Completion</span>
                          <span className="font-semibold text-foreground">{draft.progress}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all"
                            style={{ width: `${draft.progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                    {isConfirming ? (
                      <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5">
                        <span className="text-xs font-medium text-rose-700 dark:text-rose-300">Delete draft?</span>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deletingId === draft.id}
                          onClick={() => handleDelete(draft.id)}
                          className="h-7 text-xs px-2.5"
                        >
                          {deletingId === draft.id ? "Deleting..." : "Confirm"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-7 text-xs px-2"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setConfirmDeleteId(draft.id)}
                        className="min-h-[40px] gap-1.5 text-xs text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </Button>
                    )}

                    <Button asChild size="sm" className="min-h-[40px] gap-1.5 text-xs font-semibold">
                      <Link href={`/report/new?draftId=${draft.id}`}>
                        <span>Continue editing</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
