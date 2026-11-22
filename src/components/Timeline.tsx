import * as React from "react"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { cn } from "@/lib/utils"

export interface TimelineEntry {
  id: string
  fromStatus?: ReportStatusType | null
  toStatus: ReportStatusType
  actorName: string
  actorRole: string
  timestamp: string
  note?: string | null
}

interface TimelineProps {
  entries: TimelineEntry[]
  className?: string
}

export function Timeline({ entries, className }: TimelineProps) {
  if (entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No history recorded yet.</p>
  }

  return (
    <div className={cn("relative space-y-6 pl-6 before:absolute before:bottom-0 before:left-[11px] before:top-2 before:w-[2px] before:bg-border", className)}>
      {entries.map((entry, idx) => (
        <div key={entry.id || idx} className="relative group">
          {/* Timeline bullet dot */}
          <div className="absolute -left-6 top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-primary ring-4 ring-background" aria-hidden="true">
            <div className="h-2 w-2 rounded-full bg-primary-foreground" />
          </div>

          <div className="rounded-lg border border-border bg-card p-3.5 text-card-foreground shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StatusChip status={entry.toStatus} />
                <span className="text-xs text-muted-foreground">
                  by <strong className="font-semibold text-foreground">{entry.actorName}</strong> ({entry.actorRole})
                </span>
              </div>
              <time className="text-xs text-muted-foreground" dateTime={entry.timestamp}>
                {entry.timestamp}
              </time>
            </div>

            {entry.note && (
              <p className="mt-2 text-sm text-foreground bg-muted/50 rounded-md p-2.5 border border-border/50">
                &ldquo;{entry.note}&rdquo;
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
