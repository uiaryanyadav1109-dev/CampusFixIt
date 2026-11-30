"use client"

import Link from "next/link"
import { AlertTriangle, ExternalLink, CheckCircle2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import type { DuplicateMatch } from "@/server/duplicate-detection"

interface DuplicateWarningPanelProps {
  matches: DuplicateMatch[]
  reviewed: boolean
  onConfirmSameIssue: (match: DuplicateMatch) => void
  onContinueDifferent: () => void
}

export function DuplicateWarningPanel({
  matches,
  reviewed,
  onConfirmSameIssue,
  onContinueDifferent,
}: DuplicateWarningPanelProps) {
  if (matches.length === 0) return null

  return (
    <div
      role="region"
      aria-label="Similar existing reports detected"
      className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-foreground">
              Similar issues have already been reported at this location
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Review existing active tickets below to avoid duplicate work orders, or continue if this is a distinct issue.
            </p>
          </div>
        </div>
        {reviewed && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
            <CheckCircle2 className="h-3 w-3" />
            Reviewed
          </span>
        )}
      </div>

      <div className="space-y-2.5">
        {matches.map((match) => (
          <div
            key={match.id}
            className="rounded-lg border border-border bg-card p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              {match.thumbnailUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={match.thumbnailUrl}
                  alt={`Thumbnail for ${match.ticketNo}`}
                  className="h-12 w-12 rounded-md object-cover border border-border shrink-0"
                />
              )}
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-primary">{match.ticketNo}</span>
                  <StatusChip status={match.status as ReportStatusType} />
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                    {match.strengthLabel}
                  </span>
                </div>
                <p className="text-xs font-semibold text-foreground truncate">{match.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {match.categoryName} · {match.building} · {match.floor} · {match.room} · Submitted{" "}
                  {new Date(match.createdAt).toLocaleDateString()}
                </p>
                {match.matchReasons.length > 0 && (
                  <p className="text-[10px] text-muted-foreground">
                    Signals: {match.matchReasons.join(" · ")}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button asChild variant="outline" size="sm" className="h-8 text-xs gap-1">
                <Link href={`/reports/${match.id}`}>
                  <span>View existing report</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onConfirmSameIssue(match)}
                className="h-8 text-xs"
              >
                This is the same issue
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-border/60">
        <Button
          type="button"
          variant={reviewed ? "outline" : "default"}
          size="sm"
          onClick={onContinueDifferent}
          className="h-9 gap-1.5 text-xs font-semibold"
        >
          <span>{reviewed ? "Confirmed: Different issue" : "Continue reporting a different issue"}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}
