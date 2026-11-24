import * as React from "react"
import { AlertTriangle, ArrowUp, ArrowRight, ArrowDown } from "lucide-react"
import { cn } from "@/lib/utils"

export type PriorityType = "CRITICAL" | "HIGH" | "NORMAL" | "LOW"

interface PriorityBadgeProps {
  priority: PriorityType | string
  className?: string
  showIcon?: boolean
  size?: "sm" | "default"
}

const priorityConfig: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  CRITICAL: {
    label: "Critical",
    icon: AlertTriangle,
    style: "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
  },
  HIGH: {
    label: "High",
    icon: ArrowUp,
    style: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  },
  NORMAL: {
    label: "Normal",
    icon: ArrowRight,
    style: "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60",
  },
  MEDIUM: {
    label: "Medium",
    icon: ArrowRight,
    style: "bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60",
  },
  LOW: {
    label: "Low",
    icon: ArrowDown,
    style: "bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700/60",
  },
}

export function PriorityBadge({ priority, className, showIcon = true, size = "default" }: PriorityBadgeProps) {
  const normalized = (priority || "NORMAL").toUpperCase()
  const config = priorityConfig[normalized] || priorityConfig.NORMAL
  const Icon = config.icon

  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-medium rounded-full border tracking-normal select-none transition-colors",
        sizeClasses,
        config.style,
        className
      )}
    >
      {showIcon && <Icon className={size === "sm" ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"} aria-hidden="true" />}
      <span>{config.label}</span>
    </span>
  )
}
