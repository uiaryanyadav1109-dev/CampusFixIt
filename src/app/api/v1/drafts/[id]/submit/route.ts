import { NextRequest } from "next/server"
import { withAuth, apiCreated, apiError } from "@/lib/api"
import { submitDraftToReport, DraftError } from "@/server/drafts"
import { sendNotificationEmail } from "@/lib/email"
import { env } from "@/lib/env"
import { createNotification } from "@/server/notifications"

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAuth(async (user) => {
    const { id } = await context.params
    try {
      const report = await submitDraftToReport(id, user)

      await sendNotificationEmail({
        to: user.email,
        event: "REPORT_SUBMITTED",
        data: {
          ticketNo: report.ticketNo,
          title: `${report.category.name} Damage Report`,
          status: report.status,
          recipientName: user.name || "Reporter",
          location: `${report.location.building} (${report.location.floor} · ${report.location.room})`,
          priority: report.priority,
          reportUrl: `${env.APP_URL}/reports/${report.id}`,
          timestamp: new Date().toISOString(),
        },
      }).catch(() => {})

      await createNotification({
        userId: user.id,
        category: "REPORT",
        type: "REPORT_SUBMITTED",
        title: `Report ${report.ticketNo} submitted`,
        message: `${report.category.name} issue at ${report.location.building} (${report.location.room}) has been queued for verification.`,
        entityType: "Report",
        entityId: report.id,
        href: `/reports/${report.id}`,
        groupKey: `report:${report.id}:submitted`,
      })

      return apiCreated({
        id: report.id,
        ticketNo: report.ticketNo,
        status: report.status,
      })
    } catch (err) {
      if (err instanceof DraftError) {
        return apiError(err.status, err.code, err.message)
      }
      console.error("[drafts/submit] Unexpected error:", err)
      return apiError(500, "INTERNAL_ERROR", "Unable to submit draft. Your draft has been preserved.")
    }
  })
}
