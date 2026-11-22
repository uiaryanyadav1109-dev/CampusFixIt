import * as React from "react"
import Link from "next/link"
import { MapPin, Calendar, ArrowRight } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card"
import { StatusChip, type ReportStatusType } from "@/components/StatusChip"
import { PriorityBadge, type PriorityType } from "@/components/PriorityBadge"
import { Button } from "@/components/ui/button"

export interface ReportItem {
  id: string
  ticketNo: string
  category: string
  description: string
  building: string
  floor: string
  room: string
  priority: PriorityType
  status: ReportStatusType
  createdAt: string
  dueAt?: string | null
  assignedTo?: string | null
}

interface ReportCardProps {
  report: ReportItem
  actionHref?: string
  actionLabel?: string
  showAssignee?: boolean
}

export function ReportCard({
  report,
  actionHref = `/reports/${report.id}`,
  actionLabel = "View details",
  showAssignee = false,
}: ReportCardProps) {
  return (
    <Card className="flex flex-col justify-between transition-shadow hover:shadow-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-xs font-bold text-muted-foreground">
              {report.ticketNo}
            </span>
            <CardTitle className="text-base font-semibold leading-tight text-foreground mt-0.5">
              {report.category}
            </CardTitle>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <StatusChip status={report.status} />
            <PriorityBadge priority={report.priority} />
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pb-3 text-sm">
        <p className="line-clamp-2 text-muted-foreground text-xs leading-relaxed">
          {report.description}
        </p>

        <div className="flex flex-col gap-1 text-xs text-foreground/80">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate">
              {report.building} • {report.floor} • {report.room}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Reported {report.createdAt}</span>
          </div>
          {showAssignee && report.assignedTo && (
            <div className="text-xs text-primary font-medium">
              Assigned to: {report.assignedTo}
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="pt-2 border-t border-border/50">
        <Button variant="ghost" size="sm" asChild className="w-full justify-between text-xs font-semibold">
          <Link href={actionHref}>
            <span>{actionLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
