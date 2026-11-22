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
}

const statusConfig: Record<
  ReportStatusType,
  { label: string; icon: React.ComponentType<{ className?: string }>; style: string }
> = {
  SUBMITTED: {
    label: "Submitted",
    icon: Clock,
    style: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700",
  },
  VERIFIED: {
    label: "Verified",
    icon: CheckCircle2,
    style: "bg-blue-50 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  },
  ASSIGNED: {
    label: "Assigned",
    icon: UserCheck,
    style: "bg-indigo-50 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800",
  },
  IN_PROGRESS: {
    label: "In Progress",
    icon: Wrench,
    style: "bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  RESOLVED: {
    label: "Resolved",
    icon: CheckCheck,
    style: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  CLOSED: {
    label: "Closed",
    icon: Archive,
    style: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  },
  REJECTED: {
    label: "Rejected",
    icon: XCircle,
    style: "bg-rose-50 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800",
  },
}

export function StatusChip({ status, className, showIcon = true }: StatusChipProps) {
  const config = statusConfig[status] ?? statusConfig.SUBMITTED
  const Icon = config.icon

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide",
        config.style,
        className
      )}
      role="status"
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{config.label}</span>
    </span>
  )
}
