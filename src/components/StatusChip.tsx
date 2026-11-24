import * as React from "react"
import { 
  Clock, 
  CheckCircle2, 
  UserCheck, 
  Wrench, 
  CheckCheck, 
  Archive, 
  XCircle 
} from "lucide-react"
import { cn } from "@/lib/utils"

export type ReportStatusType = 
  | "SUBMITTED" 
  | "VERIFIED" 
  | "ASSIGNED" 
  | "IN_PROGRESS" 
  | "RESOLVED" 
  | "CLOSED" 
  | "REJECTED"

interface StatusChipProps {
  status: ReportStatusType
  className?: string
  showIcon?: boolean
  size?: "sm" | "default"
}

const statusConfig: Record<
  ReportStatusType,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  SUBMITTED: {
    label: "Submitted",
    icon: Clock,
    style: "bg-muted/80 text-muted-foreground border-border/80 dark:bg-muted/60 dark:text-muted-foreground",
  },
  VERIFIED: {
    label: "Verified",
    icon: CheckCircle2,
    style: "bg-[#26734D]/10 text-[#26734D] border-[#26734D]/25 dark:bg-[#70B58B]/15 dark:text-[#70B58B] dark:border-[#70B58B]/30",
  },
  ASSIGNED: {
    label: "Assigned",
    icon: UserCheck,
    style: "bg-[#5685A5]/10 text-[#5685A5] border-[#5685A5]/25 dark:bg-[#85B7D6]/15 dark:text-[#85B7D6] dark:border-[#85B7D6]/30",
  },
  IN_PROGRESS: {
    label: "In Progress",
    icon: Wrench,
    style: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
  },
  RESOLVED: {
    label: "Resolved",
    icon: CheckCheck,
    style: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
  },
  CLOSED: {
    label: "Closed",
    icon: Archive,
    style: "bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700/60",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    style: "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
  },
}

export function StatusChip({ status, className, showIcon = true, size = "default" }: StatusChipProps) {
  const config = statusConfig[status] || statusConfig.SUBMITTED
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
