import { NextRequest } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { withAuth, apiSuccess, Errors, fromZodError } from "@/lib/api"
import { can } from "@/lib/permissions"
import { createNotification } from "@/server/notifications"

const moderateReportSchema = z.object({
  postReportId: z.string().uuid(),
  decision: z.enum(["DISMISS", "HIDE_POST", "REMOVE_POST"]),
})

export async function GET() {
  return withAuth(async (user) => {
    if (!can(user, "community:moderate")) {
      return Errors.forbidden()
    }

    const items = await db.postReport.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        reason: true,
        status: true,
        createdAt: true,
        reporter: { select: { id: true, name: true, email: true } },
        post: {
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            building: true,
            status: true,
            author: { select: { id: true, name: true } },
          },
        },
      },
    })

    return apiSuccess({ items })
  })
}

export async function PATCH(request: NextRequest) {
  return withAuth(async (user) => {
    if (!can(user, "community:moderate")) {
      return Errors.forbidden()
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return Errors.validation([{ path: "body", message: "Invalid JSON payload" }])
    }

    const parsed = moderateReportSchema.safeParse(body)
    if (!parsed.success) {
      return fromZodError(parsed.error)
    }

    const { postReportId, decision } = parsed.data

    const existing = await db.postReport.findUnique({
      where: { id: postReportId },
      select: { id: true, postId: true, reporterId: true },
    })

    if (!existing) {
      return Errors.notFound("Flagged report")
    }

    const updated = await db.$transaction(async (tx) => {
      if (decision === "HIDE_POST") {
        await tx.communityPost.update({
          where: { id: existing.postId },
          data: { status: "HIDDEN" },
        })
      } else if (decision === "REMOVE_POST") {
        await tx.communityPost.update({
          where: { id: existing.postId },
          data: { status: "REMOVED" },
        })
      }

      const report = await tx.postReport.update({
        where: { id: postReportId },
        data: { status: decision === "DISMISS" ? "DISMISSED" : "RESOLVED" },
      })

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "community.post_moderated",
          entity: "PostReport",
          entityId: postReportId,
          metadata: { postId: existing.postId, decision },
        },
      })

      return report
    })

    await createNotification({
      userId: existing.reporterId,
      category: "COMMUNITY",
      type: "COMMUNITY_MODERATION",
      title: "Moderation review completed",
      message: `Your community report was reviewed (${decision.toLowerCase().replace("_", " ")}).`,
      entityType: "CommunityPost",
      entityId: existing.postId,
      href: `/community/${existing.postId}`,
      groupKey: `moderation:${postReportId}`,
    })

    return apiSuccess(updated)
  })
}
