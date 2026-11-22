import * as React from "react"
import { AlertTriangle, AlertCircle, ArrowUp, ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

export type PriorityType = "CRITICAL" | "HIGH" | "NORMAL" | "LOW"

interface PriorityBadgeProps {
  priority: PriorityType
  className?: string
  showIcon?: boolean
}

const priorityConfig: Record<
  PriorityType,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  CRITICAL: {
    label: "Critical",
    icon: AlertTriangle,
    style: "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/70 dark:text-red-300 dark:border-red-800",
  },
  HIGH: {
    label: "High",
    icon: AlertCircle,
    style: "bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800",
  },
  NORMAL: {
    label: "Normal",
    icon: ArrowUp,
    style: "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
  },
  LOW: {
    label: "Low",
    icon: ArrowDown,
    style: "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900/60 dark:text-slate-400 dark:border-slate-800",
  },
}

export function PriorityBadge({ priority, className, showIcon = true }: PriorityBadgeProps) {
  const config = priorityConfig[priority] ?? priorityConfig.NORMAL
  const Icon = config.icon

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold uppercase tracking-wider",
        config.style,
        className
      )}
      aria-label={`Priority: ${config.label}`}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{config.label}</span>
    </span>
  )
}
