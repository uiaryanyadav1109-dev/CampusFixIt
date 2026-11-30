import { cn } from "@/lib/utils"

export function DashboardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)} aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-28 rounded-xl border border-border bg-muted/50 animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 h-72 rounded-xl border border-border bg-muted/50 animate-pulse" />
        <div className="h-72 rounded-xl border border-border bg-muted/50 animate-pulse" />
      </div>
    </div>
  )
}

export function ListSkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-3", className)} aria-busy="true" aria-label="Loading list">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-24 rounded-xl border border-border bg-muted/50 animate-pulse" />
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div
      className={cn("rounded-xl border border-border bg-card overflow-hidden", className)}
      aria-busy="true"
      aria-label="Loading table"
    >
      <div className="h-10 bg-muted/60 border-b border-border" />
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="h-14 px-4 flex items-center gap-4">
            <div className="h-4 w-24 rounded bg-muted animate-pulse" />
            <div className="h-4 flex-1 rounded bg-muted animate-pulse" />
            <div className="h-5 w-20 rounded-full bg-muted animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  )
}
